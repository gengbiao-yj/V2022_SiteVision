// 绘制等时圈
import {
  CreateFillLayer,
  CreateImgMarkerLayer,
  CreateLineLayer,
  map,
  startZoom
} from '@/views/Map/utils';
import type { MapMouseEvent } from 'mapbox-gl';
import { calculateCenter, getArea, CoordinateTransform } from '@/utils';
import { mapBoxIsochrone } from '@/apis/amap';
import type { Position } from 'geojson';
import { Marker, MarkerOptions } from 'mapbox-gl';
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
  const isochronousFillLayer = ref<CreateFillLayer>(); // 多边形填充图层
  let isochronousLineLayer: CreateLineLayer | null = null; // 多边形边框图层
  let isochronousMarkerLayer: CreateImgMarkerLayer | null = null; // 多边形指示图标图层
  const isochronousDeleteMarkers: Array<Marker | null> = []; // 多边形删除图标
  let _fillLayerKey = '';
  let _borderLineLayerKey = '';
  let _markerLayerKey = '';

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
    isochronousFillLayer.value = new CreateFillLayer(
      _fillLayerKey,
      {
        'fill-color': '#cb45fe',
        'fill-opacity': 0.3
      },
      'backgroundLayer'
    );
    isochronousLineLayer = new CreateLineLayer(
      _borderLineLayerKey,
      {
        'line-color': '#cb45fe',
        'line-width': 2,
        'line-opacity': 0.8
      },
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
  };

  // 调用 mapbox api 计算等时圈数据
  const drawIsochronous = (
    fillLayerKey: string,
    borderLineLayerKey: string,
    markerLayerKey: string
  ) => {
    _fillLayerKey = fillLayerKey;
    _borderLineLayerKey = borderLineLayerKey;
    _markerLayerKey = markerLayerKey;
    map.value.setCursor('crosshair');
    if (
      !isochronousFillLayer.value &&
      !isochronousLineLayer &&
      !isochronousMarkerLayer
    ) {
      createIsochronousLayer();
    }
    const mapClick = async (e: MapMouseEvent) => {
      try {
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
        );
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
              e.properties.id = Date.now();
              e.properties.avg = 10;
              e.properties.layerType = 30;
              e.properties.layerId = 0;
              e.properties.evaluationType = 1; // 1：等时圈 2：缓冲区 3：自定义
              e.properties.isochronousType = isochronousType.value; // 等时圈类型
              e.properties.minutes = minutes + 'min'; // 等时圈时间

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
                <span style="margin-left: 5px;line-height: 8px;">
                  <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#close-one-gddcimmp"></use></svg>
                </span>`;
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
                isochronousDeleteMarkers[index]!.remove();
                isochronousDeleteMarkers.splice(index, 1, null);

                isochronousMarkerLayer!.clearIndexFeature(index);
                isochronousFillLayer.value!.clearIndexFeature(index);
                isochronousLineLayer!.clearIndexFeature(index);

                el?.querySelector('span')?.removeEventListener(
                  'click',
                  delFunc
                );
                el = null;
              };
              el.querySelector('span')?.addEventListener('click', delFunc);
              isochronousDeleteMarkers.push(marker);
            }
          });
          isochronousFillLayer.value?.features.push(...features);
          isochronousFillLayer.value?.changeFeatures();
          isochronousLineLayer?.features.push(...features);
          isochronousLineLayer?.changeFeatures();
          map.value.flyTo({
            center: [e.lngLat.lng, e.lngLat.lat],
            zoom: 14
          });
          startZoom.value = 14;
          document.getElementsByClassName('mapboxgl-ctrl-zoom')[0].innerHTML =
            '缩放级别:' + startZoom.value;
        }
        map.value.off('click', mapClick);
      } catch (e) {
        console.log(e);
        map.value.off('click', mapClick);
      }
    };
    map.value.once('click', mapClick);
  };

  // 清除等时圈图层
  const clearAllIsochronous = () => {
    isochronousDeleteMarkers.forEach(e => {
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
    isochronousDeleteMarkers,
    isochronousDrawer,
    changeIsochronousType,
    clearAllIsochronous,
    drawIsochronous
  };
};
