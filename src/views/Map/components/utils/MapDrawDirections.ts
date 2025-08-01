// 绘制导航线路
/* eslint-disable */
import { CreateCycleLayer, CreateLineLayer, map } from '@/views/Map/utils';
import { LngLatLike, MapMouseEvent } from 'mapbox-gl';
import { CoordinateTransform } from '@/utils';
import { mapBoxDirections } from '@/apis/amap';
import type { Position } from 'geojson';
import { Marker, MarkerOptions } from 'mapbox-gl';
import { Ref } from 'vue';
import * as turf from '@turf/turf';
type Type = '455001' | '455002' | '455003';

export const handleMarkDirections = () => {
  const directionsType = ref<Type>('455001'); // 导航距离类型
  const directionsFeature = ref<Position[][]>([]); // 被点击商圈的坐标数据集
  // 创建导航距离图层
  const directionsLineLayer = ref(<CreateLineLayer>{
    drawing: false
  }) as Ref<CreateLineLayer>; // 多边形边框图层
  let point: CreateCycleLayer;
  const directionsDeleteMarkers = ref<Array<Marker>>([]) as Ref<
    Array<Marker | null>
  >; // 多边形删除图标
  let _borderLineLayerKey = '';
  let _cycleLayerKey = '';
  let _styleByProp = false;
  let _layerProp: any = {};
  let _showCleanTag = true; // 显示删除按钮（地图上删除，数据库不删除）
  const points: number[][] = [];
  let tooltip: Marker; // 拖拽线指示标签
  const tooltipEl = document.createElement('div');
  tooltipEl.setAttribute('class', 'measure-line-result');
  let layerInit = false;

  const createDirectionsLayer = () => {
    if (!layerInit) {
      layerInit = true;
      point = new CreateCycleLayer(
        _cycleLayerKey,
        {
          'circle-color': '#ffffff',
          'circle-radius': 4.5,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#888'
        },
        'backgroundLayer'
      );
      const linePaint = {
        'line-color': '#ff0000',
        'line-width': 4
      } as any;
      const linePaintByProp = {
        'line-color': ['get', 'lineColor'],
        'line-width': ['get', 'width'],
        'line-dasharray': ['get', 'dasharray']
      } as any;
      directionsLineLayer.value = new CreateLineLayer(
        _borderLineLayerKey,
        _styleByProp ? linePaintByProp : linePaint,
        'backgroundLayer'
      );
      map.value.on('mouseenter', _borderLineLayerKey, () => {
        map.value.setCursor('pointer');
      });
      map.value.on('mouseleave', _borderLineLayerKey, () => {
        map.value.setCursor('');
      });
      map.value.on('click', _borderLineLayerKey, (e: any) => {
        directionsFeature.value = e.features[0];
      });
    }
  };

  /**
   * 显示拖拽线
   */
  const measureMoveDirections = (e: MapMouseEvent) => {
    const _point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
    if (points.length < 1) {
      tooltipEl.innerText = '点击选取起始点';
    } else {
      tooltipEl.innerText = '点击选取结束点';
    }
    tooltip.setLngLat(_point);
  };

  // 调用 mapbox api 计算导航距离数据
  const mapClick = async (e: MapMouseEvent) => {
    try {
      directionsLineLayer.value.drawing = true;
      // 坐标转换，将点击地图获取的 GCJ-02 坐标转为 WGS-84
      const { lat, lon } = CoordinateTransform.gcj_decrypt(
        e.lngLat.lat,
        e.lngLat.lng
      );
      points.push([lon, lat]);
      if (points.length < 2) {
        map.value.once('click', mapClick);
        return;
      } else {
        tooltip.remove();
      }
      map.value.setCursor('default');
      const type = {
        '455001': 'walking',
        '455002': 'cycling',
        '455003': 'driving'
      };
      const filterType: any = type[directionsType.value];
      const { routes } = await mapBoxDirections(
        filterType,
        points[0],
        points[1]
      );
      // 图层添加数据
      if (Array.isArray(routes) && routes.length > 0) {
        // 坐标转换，将mapBox 返回的 WGS-84 坐标转为 GCJ-02
        routes.forEach(item => {
          item.geometry.coordinates.forEach(j => {
            const { lat, lon } = CoordinateTransform.gcj_encrypt(j[1], j[0]);
            j[0] = lon;
            j[1] = lat;
          });
          const featureItem = {
            id: Date.now(),
            type: 'Feature',
            geometry: item.geometry,
            properties: {
              avg: 10,
              layerType: 20,
              layerId: 0,
              evaluationType: 1,
              directionsType: directionsType.value,
              ..._layerProp
            }
          } as any;

          // 创建删除图标
          let el: HTMLDivElement | null = document.createElement('div');
          el.setAttribute('class', 'measure-area-close font-13-500');
          const line = turf.lineString(item.geometry.coordinates);
          let len: number | string = turf.length(line);
          if (len < 1) {
            len = Math.round(len * 1000) + 'm';
          } else {
            len = len.toFixed(2) + 'km';
          }
          el.innerHTML = `
                距离:${len}
                <span style="margin-left: 5px;line-height: 8px;display:${
                  _showCleanTag ? 'block' : 'none'
                }">
                  <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#clear-gnkeo1f3"></use></svg>
                </span>`;
          el.style.display = _layerProp.styleJson.showDistance ? '' : 'none';
          const option: MarkerOptions = {
            element: el,
            anchor: 'top',
            offset: [0, 10]
          };
          const marker = new Marker(option)
            .setLngLat(
              item.geometry.coordinates[
                item.geometry.coordinates.length - 1
              ] as any
            )
            .addTo(map.value);

          // 绑定删除事件
          const index = directionsLineLayer.value!.features.length;
          const delFunc = (event: Event) => {
            event.stopPropagation();
            directionsDeleteMarkers.value[index]!.remove();
            directionsDeleteMarkers.value.splice(index, 1, null);
            directionsLineLayer.value!.clearIndexFeature(index);
            point!.clearIndexFeature(index);

            el?.querySelector('span')?.removeEventListener('click', delFunc);
            el = null;
          };
          el.querySelector('span')?.addEventListener('click', delFunc);
          directionsDeleteMarkers.value.push(marker);
          directionsLineLayer.value?.features.push(featureItem);
          directionsLineLayer.value?.changeFeatures();
          point.features.push({
            type: 'Feature',
            geometry: {
              type: 'MultiPoint',
              coordinates: [
                item.geometry.coordinates[0],
                item.geometry.coordinates[item.geometry.coordinates.length - 1]
              ]
            },
            properties: {}
          });
          point.changeFeatures();
        });
        directionsLineLayer.value.drawing = false;
      }
      map.value.off('click', mapClick);
      map.value.on('mousemove', measureMoveDirections);
      points.length = 0;

      const index = directionsLineLayer.value.features.length - 1;
      const feature = directionsLineLayer.value.features[index];
      if ('coordinates' in feature.geometry) {
        window.parent.postMessage(
          {
            origin: 'SitesVision',
            type: 'directions',
            coordinates: JSON.parse(
              JSON.stringify(feature.geometry.coordinates || [])
            )
          },
          '*'
        );
      }
    } catch (e) {
      console.log(e);
      map.value.off('click', mapClick);
    }
  };

  // 开始执行
  const drawDirections = (
    borderLineLayerKey: string,
    cycleLayerKey: string,
    styleByProp = false,
    layerProp = {
      lineColor: '#ff0000',
      fillColor: 'rgba(255,0,0,0.15)',
      width: 4,
      dasharray: [],
      styleJson: { showDistance: true }
    },
    showCleanTag = true
  ) => {
    _borderLineLayerKey = borderLineLayerKey;
    _cycleLayerKey = cycleLayerKey;
    _styleByProp = styleByProp;
    _showCleanTag = showCleanTag;
    _layerProp = layerProp;

    map.value.setCursor('crosshair');
    createDirectionsLayer();
    // 滑动鼠标显示下一个预选测量点
    tooltip = new Marker({
      element: tooltipEl,
      anchor: 'left',
      offset: [8, 0]
    })
      .setLngLat([0, 0])
      .addTo(map.value);
    map.value.on('mousemove', measureMoveDirections);
    map.value.once('click', mapClick);
  };

  // 取消执行
  const handleCancelDrawDirections = () => {
    tooltip && tooltip.remove();
    directionsLineLayer.value.drawing = true;
    map.value.off('mousemove', measureMoveDirections);
    map.value.off('click', mapClick);
  };

  // 由坐标点绘制图层
  const drawDirectionsByPoints = (
    borderLineLayerKey: string,
    cycleLayerKey: string,
    styleByProp = false,
    coordinates: Position[],
    layerProp = {
      lineColor: '#ff0000',
      fillColor: 'rgba(255,0,0,0.15)',
      width: 4,
      dasharray: [],
      styleJson: { showDistance: true }
    },
    showCleanTag = true
  ) => {
    _borderLineLayerKey = borderLineLayerKey;
    _cycleLayerKey = cycleLayerKey;
    _styleByProp = styleByProp;
    _showCleanTag = showCleanTag;
    _layerProp = layerProp;

    createDirectionsLayer();

    // 图层添加数据
    const feature = {
      id: Date.now(),
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: coordinates
      },
      properties: {
        id: Date.now(),
        avg: 10,
        layerType: 30,
        layerId: 0,
        evaluationType: 1,
        directionsType: directionsType.value,
        ..._layerProp
      }
    } as any;
    // 创建删除图标
    let el: HTMLDivElement | null = document.createElement('div');
    el.setAttribute('class', 'measure-area-close font-13-500');
    const line = turf.lineString(coordinates);
    let len: number | string = turf.length(line);
    if (len < 1) {
      len = Math.round(len * 1000) + 'm';
    } else {
      len = len.toFixed(2) + 'km';
    }
    el.innerHTML = `
      距离:${len}
        <span style="margin-left: 5px;line-height: 8px;display:${
          _showCleanTag ? 'block' : 'none'
        }">
          <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#clear-gnkeo1f3"></use></svg>
        </span>`;
    el.style.display = _layerProp.styleJson.showDistance ? '' : 'none';
    const option: MarkerOptions = {
      element: el,
      anchor: 'top',
      offset: [0, 10]
    };
    const marker = new Marker(option)
      .setLngLat(coordinates[coordinates.length - 1] as any)
      .addTo(map.value);

    // 绑定删除事件
    const index = directionsLineLayer.value!.features.length - 1;
    const delFunc = (event: Event) => {
      event.stopPropagation();
      directionsDeleteMarkers.value[index]!.remove();
      directionsDeleteMarkers.value.splice(index, 1, null);
      directionsLineLayer.value!.clearIndexFeature(index);

      el?.querySelector('span')?.removeEventListener('click', delFunc);
      el = null;
    };
    el.querySelector('span')?.addEventListener('click', delFunc);
    directionsDeleteMarkers.value.push(marker);
    directionsLineLayer.value?.features.push(feature);
    directionsLineLayer.value?.changeFeatures();
    point.features.push({
      type: 'Feature',
      geometry: {
        type: 'MultiPoint',
        coordinates: [coordinates[0], coordinates[coordinates.length - 1]]
      },
      properties: {}
    });
    point.changeFeatures();
  };

  // 清除导航距离图层
  const clearAllDirections = () => {
    directionsDeleteMarkers.value.forEach(e => {
      e && e.getElement().querySelector('span')?.click();
    });
  };

  return {
    directionsType,
    directionsFeature,
    directionsLineLayer,
    directionsDeleteMarkers,
    clearAllDirections,
    drawDirections,
    handleCancelDrawDirections,
    drawDirectionsByPoints
  };
};
