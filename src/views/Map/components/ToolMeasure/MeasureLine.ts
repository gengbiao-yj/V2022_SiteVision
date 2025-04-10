// 测量距离
import { map, CreateLineLayer, CreateCycleLayer } from '@/views/Map/utils';
import { getLength } from '@/utils';
import { MapMouseEvent, MarkerOptions, LngLatLike, Marker } from 'mapbox-gl';
import { Position } from 'geojson';

const MLTooltips = [] as Array<Array<Marker>>; // 历史测量线的tip集合 【【】】
let MLCurrentPoints = [] as Array<Position>; // 当前测量线段的点位集合【】
let MLPreCurrentPoints = [] as Array<Position>; // 当前测量线段的已选点位与预选点位集合【】
let MLCurrentTooltips = [] as Array<Marker>; // 当前测量线段的tip集合【】
let MLPoint: CreateCycleLayer;
let MLFixLine: CreateLineLayer;
let MLTooltip: Marker; // 拖拽线指示标签
const MLTooltipEl = document.createElement('div');
MLTooltipEl.setAttribute('class', 'measure-line-result');
/**
 * 功能入口
 */
export const measureLine = () => {
  // 初始化数据、图层
  initMeasureLine();

  // 单击鼠标左键增加测量点
  map.value.on('click', measureLineLeftClick);

  // 滑动鼠标显示下一个预选测量点的连线距离 tip
  MLTooltip = new Marker({
    element: MLTooltipEl,
    anchor: 'left',
    offset: [8, 0]
  })
    .setLngLat([0, 0])
    .addTo(map.value);
  map.value.on('mousemove', measureMoveLine);

  // 单击鼠标右键关闭测量功能
  map.value.once('contextmenu', () => {
    if (MLCurrentPoints.length < 2) {
      measureLineRightClickAtUnfinished();
      return;
    }
    // 取消事件关联
    map.value.off('click', measureLineLeftClick);
    map.value.off('mousemove', measureMoveLine);
    // 恢复鼠标样式
    map.value.setCursor('default');
    // 移除拖拽线相关
    MLTooltip.remove();
    // 增加删除tips
    addDeleteTip();
    if (MLPreCurrentPoints.length > MLCurrentPoints.length) {
      const index = MLFixLine.features.length - 1;
      const newFixLinePoints = computeFixedLinePoints(MLCurrentPoints);
      MLFixLine.changeIndexFeature(index, newFixLinePoints);
    }
    // 清空缓存数据
    MLCurrentPoints = [];
    MLPreCurrentPoints = [];
    MLCurrentTooltips = [];
  });
};

/**
 * 线段未测量完成时点击右键执行取消
 */
const measureLineRightClickAtUnfinished = () => {
  const index = MLTooltips.length - 1 || 0;
  const tooltips = MLTooltips[index];
  Array.isArray(tooltips) &&
    tooltips.forEach(e => {
      e.remove();
    });
  MLTooltips.splice(index, 1);

  if (!!MLPoint && Array.isArray(MLPoint.features)) {
    MLPoint.features.splice(index, 1);
    MLPoint.changeFeatures();
    MLFixLine.features.splice(index, 1);
    MLFixLine.changeFeatures();
  }
  MLTooltip && MLTooltip.remove();
  // 取消事件关联
  map.value.off('click', measureLineLeftClick);
  map.value.off('mousemove', measureMoveLine);
  // 恢复鼠标样式
  map.value.setCursor('default');
  // 清空缓存数据
  MLCurrentPoints = [];
  MLPreCurrentPoints = [];
  MLCurrentTooltips = [];
};

/**
 * 初始化数据、图层
 */
const initMeasureLine = () => {
  if (!MLPoint && !MLFixLine) {
    MLPoint = new CreateCycleLayer('MLPointLayer', {
      'circle-color': '#ffffff',
      'circle-radius': 4.5,
      'circle-stroke-width': 2,
      'circle-stroke-color': '#ff0000'
    });

    MLFixLine = new CreateLineLayer('MLFixLineLayer', {
      'line-color': '#ff0000',
      'line-width': 2,
      'line-opacity': 0.65
    });
  }
  MLTooltips.push([] as Array<Marker>);
};

/**
 * 鼠标左键单击，开启连线点选择功能
 */
const measureLineLeftClick = (e: MapMouseEvent) => {
  MLCurrentTooltips = MLTooltips[MLTooltips.length - 1];
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  getMeasureLineRes(point);
  MLCurrentPoints.push(point);
  addPoint();
};

/**
 * 获取线段长度标签
 */
const getMeasureLineRes = (coords: LngLatLike) => {
  const ele = document.createElement('div');
  ele.setAttribute('class', 'measure-line-result');
  const option: MarkerOptions = {
    element: ele,
    anchor: 'left',
    offset: [8, 0]
  };
  ele.innerText =
    MLCurrentPoints.length === 0
      ? 'start'
      : 'L：' + getLength(MLCurrentPoints, coords);
  const marker = new Marker(option).setLngLat(coords).addTo(map.value);
  MLCurrentTooltips.push(marker);
};

/**
 * 计算线段图层数据【【【p1】【p2】】,【【p2】【p3】】...】
 */
const computeFixedLinePoints = (points: Position[]) => {
  const newFixLinePoints = [] as Position[][];
  if (points.length >= 2) {
    points.forEach((e: Position, i: number) => {
      if (i >= 1) {
        const pre: Position = points[i - 1];
        const current = points[i];
        newFixLinePoints.push([pre, current]);
      }
    });
  }
  return newFixLinePoints;
};

/**
 * 增加 MLPoint 图层点位数据
 */
const addPoint = () => {
  if (MLCurrentPoints.length <= 1) {
    MLPoint.features.push({
      type: 'Feature',
      geometry: {
        type: 'MultiPoint',
        coordinates: [...MLCurrentPoints]
      },
      properties: {}
    });
    MLPoint.changeFeatures();
    // 增加固定线段图层数据
    MLFixLine.features.push({
      type: 'Feature',
      geometry: {
        type: 'MultiLineString',
        coordinates: []
      },
      properties: {}
    });
    MLFixLine.changeFeatures();
  } else {
    const index = MLPoint.features.length - 1;
    MLPoint.changeIndexFeature(index, [...MLCurrentPoints]);
    const newFixLinePoints = computeFixedLinePoints(MLCurrentPoints);
    MLFixLine.changeIndexFeature(index, newFixLinePoints);
  }
};

/**
 * 显示拖拽线
 */
const measureMoveLine = (e: MapMouseEvent) => {
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  if (MLCurrentPoints.length > 0) {
    const index = MLFixLine.features.length - 1;
    MLPreCurrentPoints = [...MLCurrentPoints, point];
    const newFixLinePoints = computeFixedLinePoints(MLPreCurrentPoints);
    MLTooltipEl.innerText = 'L：' + getLength(MLCurrentPoints, point);
    MLFixLine.changeIndexFeature(index, newFixLinePoints);
  } else {
    MLTooltipEl.innerText = '点击左键开始测量，右键结束测量';
  }
  MLTooltip.setLngLat(point);
};

/**
 * 测量结束，增加删除用的tip
 */
const addDeleteTip = () => {
  // 创建 tip
  const endPoint = MLCurrentPoints[MLCurrentPoints.length - 1] as LngLatLike;
  let el: HTMLDivElement | null = document.createElement('div');
  el.setAttribute('class', 'measure-line-close');
  el.innerText = 'X';
  const option: MarkerOptions = {
    element: el,
    anchor: 'top',
    offset: [0, 10]
  };
  const marker = new Marker(option).setLngLat(endPoint).addTo(map.value);

  // 绑定删除事件
  const index = MLTooltips.length - 1;
  const delFunc = (event: Event) => {
    event.stopPropagation();
    const tooltips = MLTooltips[index];
    tooltips.forEach(e => {
      e.remove();
    });
    MLTooltips.splice(index, 1, []);
    MLPoint.clearIndexFeature(index);
    MLFixLine.clearIndexFeature(index);
    el?.removeEventListener('click', delFunc);
    el = null;
  };
  el.addEventListener('click', delFunc);
  MLCurrentTooltips.push(marker);
};

// 全部清除
export const clearAllML = () => {
  MLTooltips.forEach(e => {
    e.forEach(ee => {
      ee && ee.getElement().click();
    });
  });
};
