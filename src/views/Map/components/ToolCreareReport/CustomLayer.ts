/**
 * 自定义
 */
import { Position } from 'geojson';
import {
  CreateCycleLayer,
  CreateFillLayer,
  CreateImgMarkerLayer,
  CreateLineLayer,
  map,
  ReportLayerInfoDrawer
} from '@/views/Map/utils';
import { calculateCenter, getArea } from '@/utils';
import { LngLatLike, MapMouseEvent, Marker, MarkerOptions } from 'mapbox-gl';

let MApoints = [] as Position[]; // 本次测量采集点集合
let ppPosition = [] as Position[][];
let MAPointLayer: CreateCycleLayer; // 面积测量点位图层
let MALineLayer: CreateLineLayer; // 面积测量线段图层
export let MAFillLayer: CreateFillLayer; // 面积测量填充图层
let customMarkerLayer: CreateImgMarkerLayer; // 多边形指示图标图层
let MLTooltip: Marker; // 拖拽线指示标签
const MLTooltipEl = document.createElement('div');
MLTooltipEl.setAttribute('class', 'measure-line-result');
export const customDrawer = ref(false); // 商圈分析弹窗
export const customFeature = ref<Position[][]>([]); // 被点击商圈的坐标数据集
export const btnDisabled = ref(false);

// 左键采集本次测量所需点位
const measureAreaLeftClick = (e: MapMouseEvent) => {
  MApoints.push([e.lngLat.lng, e.lngLat.lat]);
  ppPosition = [[...MApoints, MApoints[0]]];
  if (MApoints.length === 1) {
    MAPointLayer.features.push({
      type: 'Feature',
      geometry: {
        type: 'MultiPoint',
        coordinates: MApoints
      },
      properties: {}
    });
    MALineLayer.features.push({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: ppPosition
      },
      properties: {}
    });
    MAFillLayer.features.push({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: ppPosition
      },
      properties: {
        id: Date.now(),
        avg: 10,
        layerType: 30,
        layerId: 0,
        evaluationType: 3 // 1：等时圈 2：缓冲区 3：自定义
      }
    });
    MAPointLayer.changeFeatures();
    MALineLayer.changeFeatures();
    MAFillLayer.changeFeatures();
  } else {
    const index = MAPointLayer.features.length - 1;
    MAPointLayer.changeIndexFeature(index, MApoints);
    MALineLayer.changeIndexFeature(index, ppPosition);
    MAFillLayer.changeIndexFeature(index, ppPosition);
  }
};

// 右键结束测量
const measureAreaRightClick = () => {
  if (MApoints.length < 3) {
    ElMessage.warning(
      '至少需要标注三个点位才能进行面积测量，请继续单击左键选取标注点。'
    );
    map.value.once('contextmenu', measureAreaRightClick);
    return;
  }
  btnDisabled.value = false;
  // 消除动态更新的点
  const index = MAFillLayer.features.length - 1;
  MAFillLayer.changeIndexFeature(index, ppPosition);
  MLTooltip.remove();
  getMARes();

  MApoints = [] as Position[]; // 本次测量采集点集合
  ppPosition = [] as Position[][]; // 本次测量采集点集合
  map.value.off('click', measureAreaLeftClick);
  map.value.off('mousemove', measureMoveArea);
  map.value.setCursor('default');
  // 直接打开抽屉
  const _feature: any = MAFillLayer.features[index];
  if (_feature) {
    customFeature.value = _feature;
    _feature.properties.centerPoint = calculateCenter(
      _feature.geometry.coordinates[0]
    ) as any;
    !customDrawer.value && (customDrawer.value = true);
  }
};

// 鼠标拖动动态变更测量面积
const measureMoveArea = (e: MapMouseEvent) => {
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  if (MApoints.length < 1) {
    MLTooltipEl.innerText = '点击左键开始测量，右键结束测量';
  } else if (MApoints.length < 3) {
    MLTooltipEl.innerText = '请继续点击选取坐标点';
  } else {
    const fillMovePoints = [[...MApoints, point, MApoints[0]]];
    const index = MAFillLayer.features.length - 1;
    MAFillLayer.changeIndexFeature(index, fillMovePoints);
    MLTooltipEl.innerText = getArea(MApoints, point);
  }
  MLTooltip.setLngLat(point);
};

// 结束测量，增加面积结果以及删除tip
export const MAResTips: Array<Marker | null> = [];
const getMARes = () => {
  // 增加 tip
  const centerPoint = calculateCenter(MApoints) as any;
  customMarkerLayer?.features.push({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: centerPoint
    },
    properties: {}
  });
  customMarkerLayer?.changeFeatures();
  let el: HTMLDivElement | null = document.createElement('div');
  el.setAttribute('class', 'measure-area-close');
  el.innerHTML = `
    面积:${getArea(MApoints)}
    <span style="margin-left: 5px;line-height: 8px;">
      <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#clear-gnkeo1f3"></use></svg>
    </span>`;
  const option: MarkerOptions = {
    element: el,
    anchor: 'top',
    offset: [0, 10]
  };
  const marker = new Marker(option).setLngLat(centerPoint).addTo(map.value);
  MAResTips.push(marker);

  // 删除事件
  const index = MAResTips.length - 1;
  const delFnc = (event: Event) => {
    event.stopPropagation();
    // 删除结果 tip
    const delMarker = MAResTips[index];
    delMarker?.remove();
    MAResTips.splice(index, 1, null);
    // 删除对应图层数据
    MAPointLayer.clearIndexFeature(index);
    MALineLayer.clearIndexFeature(index);
    MAFillLayer.clearIndexFeature(index);
    customMarkerLayer.clearIndexFeature(index);
    el?.querySelector('span')?.removeEventListener('click', delFnc);
    el = null;
    ReportLayerInfoDrawer.value && (ReportLayerInfoDrawer.value = false);
  };
  el.querySelector('span')?.addEventListener('click', delFnc);
};

// 执行入口
export const measureArea = () => {
  map.value.setCursor('crosshair');
  // 新建图层
  if (!MAPointLayer && !MALineLayer && !MAFillLayer) {
    MAPointLayer = new CreateCycleLayer(
      'customPointLayer',
      {
        'circle-color': '#ffffff',
        'circle-radius': 4.5,
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ff0000'
      },
      'backgroundLayer'
    );
    MALineLayer = new CreateLineLayer(
      'customLineLayer',
      {
        'line-color': '#ff0000',
        'line-width': 2,
        'line-opacity': 0.65
      },
      'backgroundLayer'
    );
    MAFillLayer = new CreateFillLayer(
      'customFillLayer',
      {
        'fill-color': '#ff0000',
        'fill-opacity': 0.15
      },
      'backgroundLayer'
    );
    customMarkerLayer = new CreateImgMarkerLayer(
      'customMarkerLayer',
      { 'icon-opacity': 1 },
      require('@/assets/img/map/slmcom.png'),
      0
    );
  }
  MLTooltip = new Marker({
    element: MLTooltipEl,
    anchor: 'left',
    offset: [8, 0]
  })
    .setLngLat([0, 0])
    .addTo(map.value);
  map.value.on('mousemove', measureMoveArea);
  map.value.on('click', measureAreaLeftClick);
  map.value.once('contextmenu', measureAreaRightClick);
  map.value.on('mouseenter', ['customFillLayer'], () => {
    map.value.setCursor('pointer');
  });
  map.value.on('mouseleave', ['customFillLayer'], () => {
    map.value.setCursor('');
  });
  map.value.on('click', 'customFillLayer', (e: any) => {
    if (!btnDisabled.value) {
      customFeature.value = e.features[0];
      e.features[0].properties.centerPoint = calculateCenter(
        e.features[0].geometry.coordinates[0]
      ) as any;
      !customDrawer.value && (customDrawer.value = true);
    }
  });
  btnDisabled.value = true;
};

// 取消执行
export const cancelMeasureArea = () => {
  MLTooltip && MLTooltip.remove();
  map.value.off('mousemove', measureMoveArea);
  map.value.off('click', measureAreaLeftClick);
  map.value.off('contextmenu', measureAreaRightClick);
  btnDisabled.value = false;
};

// 清除缓冲区图层
export const clearCustomLayer = () => {
  MAResTips.forEach(e => {
    e && e.getElement().querySelector('span')?.click();
  });
};
