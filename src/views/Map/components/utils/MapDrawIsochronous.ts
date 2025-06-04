// 绘制等时圈
/* eslint-disable */
import { ElLoading } from 'element-plus';
import {
  CreateFillLayer,
  CreateImgMarkerLayer,
  CreateLineLayer,
  map,
  ReportLayerInfoDrawer
} from '@/views/Map/utils';
import type { MapMouseEvent } from 'mapbox-gl';
import { calculateCenter, getArea, CoordinateTransform } from '@/utils';
import { mapBoxIsochrone } from '@/apis/amap';
import type { Position } from 'geojson';
import { Marker, MarkerOptions } from 'mapbox-gl';
import { Ref } from 'vue';
import { cancelBufferArea } from '@/views/Map/components/ToolCreareReport/BufferAreaLayer';
type Type = '455001' | '455002' | '455003';
type Marks = '1min' | '5min' | '10min' | '30min';

export const handleMarkIsochronous = () => {
  const isochronousType = ref<Type>('455001'); // 等时圈类型
  const isochronousTime = ref<number>(5); // 等时圈时间
  const isochronousMarks = ref<Record<number, Marks>>({
    1: '1min',
    30: '30min'
  });
  const isochronousMin = ref<1 | 5>(1);
  const isochronousMax = ref<10 | 30>(30);
  const isochronousDrawer = ref(false); // 商圈分析弹窗
  const isochronousFeature = ref<Position[][]>([]); // 被点击商圈的坐标数据集
  // 创建等时圈图层
  const isochronousFillLayer = ref(<CreateFillLayer>{
    drawing: false
  }) as Ref<CreateFillLayer>; // 多边形填充图层
  const isochronousLineLayer = ref<CreateLineLayer>(); // 多边形边框图层
  let isochronousMarkerLayer: CreateImgMarkerLayer | null = null; // 多边形指示图标图层
  const isochronousDeleteMarkers = ref<Array<Marker>>([]) as Ref<
    Array<Marker | null>
  >; // 多边形删除图标
  let _fillLayerKey = '';
  let _borderLineLayerKey = '';
  let _markerLayerKey = '';
  let _styleByProp = false;
  let _layerProp: any = {};
  let _showCleanTag = true;

  // 修改等时圈范围
  const changeIsochronousType = (val: Type) => {
    if (val === '455001' || val === '455002') {
      isochronousMarks.value = {
        1: '1min',
        30: '30min'
      };
      isochronousTime.value = 5;
      isochronousMin.value = 1;
      isochronousMax.value = 30;
    } else if (val === '455003') {
      isochronousMarks.value = {
        5: '5min',
        10: '10min'
      };
      isochronousTime.value = 10;
      isochronousMin.value = 5;
      isochronousMax.value = 10;
    }
  };
  const createIsochronousLayer = () => {
    if (!isochronousLineLayer.value && !isochronousMarkerLayer) {
      const linePaint = {
        'line-color': '#ff0000',
        'line-width': 4
      } as any;
      const linePaintByProp = {
        'line-color': ['get', 'lineColor'],
        'line-width': ['get', 'width'],
        'line-dasharray': ['get', 'dasharray']
      } as any;
      const fillPaint = {
        'fill-color': 'rgba(255,0,0,0.15)'
      } as any;
      const fillPaintByProp = {
        'fill-color': ['get', 'fillColor']
      } as any;
      isochronousFillLayer.value = new CreateFillLayer(
        _fillLayerKey,
        _styleByProp ? fillPaintByProp : fillPaint,
        'backgroundLayer'
      );
      isochronousLineLayer.value = new CreateLineLayer(
        _borderLineLayerKey,
        _styleByProp ? linePaintByProp : linePaint,
        'backgroundLayer'
      );
      isochronousMarkerLayer = new CreateImgMarkerLayer(
        _markerLayerKey,
        { 'icon-opacity': 1 },
        require('@/assets/img/map/slmcom.png'),
        0
      );
      map.value.on('mouseenter', _fillLayerKey, () => {
        map.value.setCursor('pointer');
      });
      map.value.on('mouseleave', _fillLayerKey, () => {
        map.value.setCursor('');
      });
      map.value.on('click', _fillLayerKey, (e: any) => {
        isochronousFeature.value = e.features[0];
        e.features[0].properties.centerPoint = calculateCenter(
          e.features[0].geometry.coordinates[0]
        ) as any;
        !isochronousDrawer.value && (isochronousDrawer.value = true);
      });
    }
  };

  // 调用 mapbox api 计算等时圈数据
  const mapClick = async (e: MapMouseEvent) => {
    try {
      isochronousFillLayer.value.drawing = true;
      const loading = ElLoading.service({
        lock: true,
        text: 'Loading',
        background: 'rgba(225,225,225,0.41)'
      });
      map.value.setCursor('default');
      const type = {
        '455001': 'walking',
        '455002': 'cycling',
        '455003': 'driving'
      };
      const filterType: any = type[isochronousType.value];
      const minutes = isochronousTime.value;
      // 坐标转换，将点击地图获取的 GCJ-02 坐标转为 WGS-84
      const { lat, lon } = CoordinateTransform.gcj_decrypt(
        e.lngLat.lat,
        e.lngLat.lng
      );
      const { features } = await mapBoxIsochrone(
        filterType,
        lon,
        lat,
        minutes
      ).finally(() => {
        loading.close();
      });
      // 图层添加数据
      if (Array.isArray(features) && features.length > 0) {
        // 坐标转换，将mapBox 返回的 WGS-84 坐标转为 GCJ-02
        features.forEach(e => {
          e.geometry.coordinates[0].forEach(j => {
            const { lat, lon } = CoordinateTransform.gcj_encrypt(j[1], j[0]);
            j[0] = lon;
            j[1] = lat;
          });
          if (e.properties) {
            e.id = Date.now();
            e.properties = {
              avg: 10,
              layerType: 30,
              layerId: 0,
              evaluationType: 1,
              isochronousType: isochronousType.value,
              minutes: minutes + 'min',
              ..._layerProp
            };

            const centerPoint = calculateCenter(
              e.geometry.coordinates[0]
            ) as any;
            isochronousMarkerLayer?.features.push({
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: centerPoint
              },
              properties: {}
            });
            isochronousMarkerLayer?.changeFeatures();

            // 创建删除图标
            const area = getArea(e.geometry.coordinates[0]);
            let el: HTMLDivElement | null = document.createElement('div');
            el.setAttribute('class', 'measure-area-close font-13-500');
            el.innerHTML = `
                面积:${area}
                <span style="margin-left: 5px;line-height: 8px;display:${
                  _showCleanTag ? 'block' : 'none'
                }">
                  <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#clear-gnkeo1f3"></use></svg>
                </span>`;
            el.style.display = _layerProp.styleJson.showArea ? '' : 'none';
            const option: MarkerOptions = {
              element: el,
              anchor: 'top',
              offset: [0, 10]
            };
            const marker = new Marker(option)
              .setLngLat(centerPoint)
              .addTo(map.value);

            // 绑定删除事件
            const index = isochronousMarkerLayer!.features.length - 1;
            const delFunc = (event: Event) => {
              event.stopPropagation();
              isochronousDeleteMarkers.value[index]!.remove();
              isochronousDeleteMarkers.value.splice(index, 1, null);

              isochronousMarkerLayer!.clearIndexFeature(index);
              isochronousFillLayer.value!.clearIndexFeature(index);
              isochronousLineLayer.value!.clearIndexFeature(index);

              el?.querySelector('span')?.removeEventListener('click', delFunc);
              el = null;
              ReportLayerInfoDrawer.value &&
                (ReportLayerInfoDrawer.value = false);
            };
            el.querySelector('span')?.addEventListener('click', delFunc);
            isochronousDeleteMarkers.value.push(marker);
          }
        });
        isochronousFillLayer.value?.features.push(...features);
        isochronousFillLayer.value?.changeFeatures();
        isochronousLineLayer.value?.features.push(...features);
        isochronousLineLayer.value?.changeFeatures();
        isochronousFillLayer.value.drawing = false;

        // 直接打开抽屉
        const _feature: any = features[0];
        if (_feature) {
          isochronousFeature.value = _feature;
          _feature.properties.centerPoint = calculateCenter(
            _feature.geometry.coordinates[0]
          ) as any;
          !isochronousDrawer.value && (isochronousDrawer.value = true);
        }
      }
      map.value.off('click', mapClick);
    } catch (e) {
      console.log(e);
      map.value.off('click', mapClick);
    }
  };
  const drawIsochronous = (
    fillLayerKey: string,
    borderLineLayerKey: string,
    markerLayerKey: string,
    styleByProp = false,
    layerProp = {
      lineColor: '#ff0000',
      fillColor: 'rgba(255,0,0,0.15)',
      width: 4,
      dasharray: [],
      styleJson: { showArea: true }
    },
    showCleanTag = true
  ) => {
    _fillLayerKey = fillLayerKey;
    _borderLineLayerKey = borderLineLayerKey;
    _markerLayerKey = markerLayerKey;
    _styleByProp = styleByProp;
    _layerProp = layerProp;
    _showCleanTag = showCleanTag;

    map.value.setCursor('crosshair');
    createIsochronousLayer();
    map.value.once('click', mapClick);
  };

  // 取消执行
  const cancelDrawIsochronous = () => {
    map.value.off('click', mapClick);
  };

  // 由坐标点绘制图层
  const drawIsochronousByPoints = (
    fillLayerKey: string,
    borderLineLayerKey: string,
    markerLayerKey: string,
    styleByProp = false,
    coordinates: Position[][],
    layerProp = {
      lineColor: '#ff0000',
      fillColor: 'rgba(255,0,0,0.15)',
      width: 4,
      dasharray: [],
      styleJson: { showArea: true }
    },
    showCleanTag = true
  ) => {
    _fillLayerKey = fillLayerKey;
    _borderLineLayerKey = borderLineLayerKey;
    _markerLayerKey = markerLayerKey;
    _styleByProp = styleByProp;
    _showCleanTag = showCleanTag;

    createIsochronousLayer();

    // 图层添加数据
    const feature = {
      id: Date.now(),
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: coordinates
      },
      properties: {
        id: Date.now(),
        avg: 10,
        layerType: 30,
        layerId: 0,
        evaluationType: 1,
        isochronousType: isochronousType.value,
        minutes: isochronousTime.value + 'min',
        ...layerProp
      }
    } as any;
    const centerPoint = calculateCenter(coordinates[0]) as any;
    isochronousMarkerLayer?.features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: centerPoint
      },
      properties: {}
    });
    isochronousMarkerLayer?.changeFeatures();
    // 创建删除图标
    const area = getArea(coordinates[0]);
    let el: HTMLDivElement | null = document.createElement('div');
    el.setAttribute('class', 'measure-area-close font-13-500');
    el.innerHTML = `
      面积:${area}
        <span style="margin-left: 5px;line-height: 8px;display:${
          _showCleanTag ? 'block' : 'none'
        }">
          <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#clear-gnkeo1f3"></use></svg>
        </span>`;
    el.style.display = layerProp.styleJson.showArea ? '' : 'none';
    const option: MarkerOptions = {
      element: el,
      anchor: 'top',
      offset: [0, 10]
    };
    const marker = new Marker(option).setLngLat(centerPoint).addTo(map.value);

    // 绑定删除事件
    const index = isochronousMarkerLayer!.features.length - 1;
    const delFunc = (event: Event) => {
      event.stopPropagation();
      isochronousDeleteMarkers.value[index]!.remove();
      isochronousDeleteMarkers.value.splice(index, 1, null);

      isochronousMarkerLayer!.clearIndexFeature(index);
      isochronousFillLayer.value!.clearIndexFeature(index);
      isochronousLineLayer.value!.clearIndexFeature(index);

      el?.querySelector('span')?.removeEventListener('click', delFunc);
      el = null;
      ReportLayerInfoDrawer.value && (ReportLayerInfoDrawer.value = false);
    };
    el.querySelector('span')?.addEventListener('click', delFunc);
    isochronousDeleteMarkers.value.push(marker);
    isochronousFillLayer.value?.features.push(feature);
    isochronousFillLayer.value?.changeFeatures();
    isochronousLineLayer.value?.features.push(feature);
    isochronousLineLayer.value?.changeFeatures();
  };

  // 清除等时圈图层
  const clearAllIsochronous = () => {
    isochronousDeleteMarkers.value.forEach(e => {
      e && e.getElement().querySelector('span')?.click();
    });
  };

  return {
    isochronousType,
    isochronousTime,
    isochronousMarks,
    isochronousMin,
    isochronousMax,
    isochronousFeature,
    isochronousFillLayer,
    isochronousLineLayer,
    isochronousDeleteMarkers,
    isochronousDrawer,
    changeIsochronousType,
    clearAllIsochronous,
    drawIsochronous,
    cancelDrawIsochronous,
    drawIsochronousByPoints
  };
};
