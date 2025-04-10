// 测量圆面积，圆直径可拖拽调整
import {
  map,
  CreateLineLayer,
  CreateCycleLayer,
  CreateFillLayer
} from '@/views/Map/utils';
import { createGeoJSONCircle, getArea, getLength } from '@/utils';
import { MapMouseEvent, MarkerOptions, LngLatLike, Marker } from 'mapbox-gl';
import { Position } from 'geojson';
import { getLengthKM } from '@/utils/map';

const MCTooltips = [] as Array<Array<Marker>>; // 历史测量圆圈的tip集合 【【】】
let MCCurrentPoints = [] as Array<Position>; // 当前测量圆圈的半径点位（半径两端端点）集合【】
let MCPreCurrentPoints = [] as Array<Position>; // 当前测量圆圈（未结束时）的半径起点与结束点（半径两端端点，其中末端点随鼠标移动而改变）集合【】
let MCCurrentTooltips = [] as Array<Marker>; // 当前测量圆圈的tip集合【】
let MCPoint: CreateCycleLayer; // 历史测量圆圈半径两端端点的图层，features 是多点point [[position[]]]
let MCFixLine: CreateLineLayer; // 历史测量圆圈半径线段的图层，features 是多线段line [[position[], position[]], [position[], position[]]]
let MCLineLayer: CreateLineLayer; // 测量圆圈边框图层
let MCFillLayer: CreateFillLayer; // 测量圆圈填充图层
let MCTooltip: Marker; // 拖拽线指示标签
let currentRet = [] as number[][]; // 当前测量圆圈的点位（每个圆圈由64个点位组成）
const MCTooltipEl = document.createElement('div');
MCTooltipEl.setAttribute('class', 'measure-line-result');
/**
 * 功能入口
 */
export const measureCycleArea = () => {
  // 初始化数据、图层
  initMeasureLine();

  // 单击鼠标左键增加测量点
  map.value.on('click', measureCycleLeftClick);

  // 滑动鼠标显示下一个预选测量点的连线距离 tip
  MCTooltip = new Marker({
    element: MCTooltipEl,
    anchor: 'left',
    offset: [8, 0]
  })
    .setLngLat([0, 0])
    .addTo(map.value);
  map.value.on('mousemove', measureMoveLine);

  // 单击鼠标右键关闭测量功能
  map.value.once('contextmenu', measureCycleRightClick);
};

/**
 * 结束测量功能
 */
const measureCycleRightClick = () => {
  if (MCCurrentPoints.length < 2) {
    measureLineRightClickAtUnfinished();
    return;
  }
  // 取消事件关联
  map.value.off('click', measureCycleLeftClick);
  map.value.off('mousemove', measureMoveLine);
  // 恢复鼠标样式
  map.value.setCursor('default');
  // 移除拖拽线相关
  MCTooltip.remove();
  // 增加删除tips
  addDeleteTip();
  if (MCPreCurrentPoints.length > MCCurrentPoints.length) {
    const index = MCFixLine.features.length - 1;
    const newFixLinePoints = computeFixedLinePoints(MCCurrentPoints);
    MCFixLine.changeIndexFeature(index, newFixLinePoints);
  }
  // 清空缓存数据
  MCCurrentPoints = [];
  MCPreCurrentPoints = [];
  MCCurrentTooltips = [];
};

/**
 * 线段未测量完成时点击右键执行取消
 */
const measureLineRightClickAtUnfinished = () => {
  const index = MCTooltips.length - 1 || 0;
  const tooltips = MCTooltips[index];
  Array.isArray(tooltips) &&
    tooltips.forEach(e => {
      e.remove();
    });
  MCTooltips.splice(index, 1);

  if (!!MCPoint && Array.isArray(MCPoint.features)) {
    MCPoint.features.splice(index, 1);
    MCPoint.changeFeatures();
    MCFixLine.features.splice(index, 1);
    MCFixLine.changeFeatures();
    MCLineLayer.clearIndexFeature(index);
    MCFillLayer.clearIndexFeature(index);
  }
  MCTooltip && MCTooltip.remove();
  // 取消事件关联
  map.value.off('click', measureCycleLeftClick);
  map.value.off('mousemove', measureMoveLine);
  // 恢复鼠标样式
  map.value.setCursor('default');
  // 清空缓存数据
  MCCurrentPoints = [];
  MCPreCurrentPoints = [];
  MCCurrentTooltips = [];
};

/**
 * 初始化数据、图层
 */
const initMeasureLine = () => {
  if (!MCPoint && !MCFixLine) {
    MCPoint = new CreateCycleLayer('MCPointLayer', {
      'circle-color': '#ffffff',
      'circle-radius': 4.5,
      'circle-stroke-width': 2,
      'circle-stroke-color': '#ff0000'
    });
    map.value.on('mouseenter', 'MCPointLayer', () => {
      map.value.setPaintProperty(
        'MCPointLayer',
        'circle-stroke-color',
        '#3bb2d0'
      );
      map.value.setCursor('move');
    });
    map.value.on('mouseleave', 'MCPointLayer', () => {
      map.value.setPaintProperty(
        'MCPointLayer',
        'circle-stroke-color',
        '#ff0000'
      );
      map.value.setCursor('');
    });
    map.value.on('mousedown', 'MCPointLayer', (e: MapMouseEvent) => {
      e.preventDefault();
      // 找出当前点击点位在哪个圆圈上（比较点击点与圆圈半径两端点的距离，找出最短的，确认当前要操作的圆圈以及半径端点）
      const coords = [e.lngLat.lng, e.lngLat.lat];
      const distance = [] as any[];
      MCPoint.features.forEach((a: any, i: number) => {
        const point0 = a.geometry.coordinates[0];
        const point1 = a.geometry.coordinates[1];
        if (point0 && point1) {
          distance.push({
            l: Math.round(getLengthKM([point0, coords]) * 1000),
            featuresI: i,
            coordinatesI: 0,
            point: point1
          });
          distance.push({
            l: Math.round(getLengthKM([point1, coords]) * 1000),
            featuresI: i,
            coordinatesI: 1,
            point: point0
          });
        }
      });
      distance.sort((a, b) => {
        return a.l - b.l;
      });
      map.value.setCursor('grab');
      const fnc = (e: MapMouseEvent) => {
        onMCPointLayerPointMove(
          e,
          distance[0].featuresI,
          distance[0].coordinatesI,
          distance[0].point
        );
      };
      map.value.on('mousemove', fnc);
      map.value.once('mouseup', () => {
        map.value.off('mousemove', fnc);
      });
    });

    MCFixLine = new CreateLineLayer('MCFixLineLayer', {
      'line-color': '#ff0000',
      'line-width': 2,
      'line-opacity': 0.65
    });

    MCLineLayer = new CreateLineLayer('MCLineLayer', {
      'line-color': '#ff0000',
      'line-width': 2,
      'line-opacity': 0.65
    });
    MCFillLayer = new CreateFillLayer('MCFillLayer', {
      'fill-color': '#ff0000',
      'fill-opacity': 0.15
    });
  }
  MCTooltips.push([] as Array<Marker>);
};

/**
 * 鼠标拖拽圆圈半径端点，重新绘制圆圈
 */
const onMCPointLayerPointMove = (
  e: MapMouseEvent,
  featuresI: number,
  coordinatesI: number,
  point: [number, number]
) => {
  const coords = [e.lngLat.lng, e.lngLat.lat] as [number, number];
  const newPoints = coordinatesI === 0 ? [coords, point] : [point, coords];
  // 更新半径端点图层
  MCPoint.changeIndexFeature(featuresI, newPoints);
  // 更新半径线图层
  const newFixLinePoints = computeFixedLinePoints(newPoints);
  MCFixLine.changeIndexFeature(featuresI, newFixLinePoints);
  // 更新圆圈
  const radius = getLengthKM(newPoints);
  currentRet = createGeoJSONCircle(
    newPoints[0] as [number, number],
    radius,
    64
  );
  MCFillLayer.changeIndexFeature(featuresI, [currentRet]);
  MCLineLayer.changeIndexFeature(featuresI, [currentRet]);
  // 更新半径提示标签
  MCTooltips[featuresI][0].setLngLat(newPoints[1]);
  let len: string | number = radius;
  if (len < 1) {
    len = Math.round(len * 1000) + 'm';
  } else {
    len = len.toFixed(2) + 'km';
  }
  MCTooltips[featuresI][0].getElement().innerText = 'R：' + len;
  // 面积提示标签
  MCTooltips[featuresI][1].setLngLat(newPoints[0]);
  MCTooltips[featuresI][1].getElement().innerText =
    'S：' + getArea(currentRet) + ' X';
};

/**
 * 鼠标左键单击，开启连线点选择功能
 */
const measureCycleLeftClick = (e: MapMouseEvent) => {
  MCCurrentTooltips = MCTooltips[MCTooltips.length - 1];
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  getMeasureLineRes(point);
  MCCurrentPoints.push(point);
  addPoint();
};

/**
 * 获取线段长度标签
 */
const getMeasureLineRes = (coords: LngLatLike) => {
  if (MCCurrentPoints.length <= 0) return;
  const ele = document.createElement('div');
  ele.setAttribute('class', 'measure-line-result');
  const option: MarkerOptions = {
    element: ele,
    anchor: 'left',
    offset: [8, 0]
  };
  ele.innerText = 'R：' + getLength(MCCurrentPoints, coords);
  const marker = new Marker(option).setLngLat(coords).addTo(map.value);
  MCCurrentTooltips.push(marker);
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
 * 增加 MCPoint 图层点位数据
 */
const addPoint = () => {
  if (MCCurrentPoints.length <= 1) {
    MCPoint.features.push({
      type: 'Feature',
      geometry: {
        type: 'MultiPoint',
        coordinates: [...MCCurrentPoints]
      },
      properties: {}
    });
    MCPoint.changeFeatures();
    // 增加固定线段图层数据
    MCFixLine.features.push({
      type: 'Feature',
      geometry: {
        type: 'MultiLineString',
        coordinates: []
      }, // [[[],[]], [[],[]]]
      properties: {}
    });
    MCFixLine.changeFeatures();
    MCFillLayer.features.push({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: []
      },
      properties: {}
    });
    MCLineLayer.features.push({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: []
      },
      properties: {}
    });
  } else {
    const index = MCPoint.features.length - 1;
    MCPoint.changeIndexFeature(index, [...MCCurrentPoints]);
    const newFixLinePoints = computeFixedLinePoints(MCCurrentPoints);
    MCFixLine.changeIndexFeature(index, newFixLinePoints);
    measureCycleRightClick();
    map.value.off('contextmenu', measureCycleRightClick);
  }
};

/**
 * 显示拖拽线
 */
const measureMoveLine = (e: MapMouseEvent) => {
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  if (MCCurrentPoints.length > 0) {
    const index = MCFixLine.features.length - 1;
    MCPreCurrentPoints = [...MCCurrentPoints, point];
    const newFixLinePoints = computeFixedLinePoints(MCPreCurrentPoints);
    MCTooltipEl.innerText = 'R：' + getLength(MCCurrentPoints, point);
    MCFixLine.changeIndexFeature(index, newFixLinePoints);

    // 绘制圆圈
    const radius = getLengthKM(MCPreCurrentPoints);
    currentRet = createGeoJSONCircle(
      MCCurrentPoints[0] as [number, number],
      radius,
      64
    );
    MCFillLayer.changeIndexFeature(index, [currentRet]);
    MCLineLayer.changeIndexFeature(index, [currentRet]);
  } else {
    MCTooltipEl.innerText = '点击左键开始测量，右键结束测量';
  }
  MCTooltip.setLngLat(point);
};

/**
 * 测量结束，增加删除用的tip
 */
const addDeleteTip = () => {
  // 创建 tip
  const startPoint = MCCurrentPoints[0] as LngLatLike;
  let el: HTMLDivElement | null = document.createElement('div');
  el.setAttribute('class', 'measure-line-close');
  el.innerText = 'S：' + getArea(currentRet) + ' X';
  const option: MarkerOptions = {
    element: el,
    anchor: 'top',
    offset: [0, 10]
  };
  const marker = new Marker(option).setLngLat(startPoint).addTo(map.value);

  // 绑定删除事件
  const index = MCTooltips.length - 1;
  const delFunc = (event: Event) => {
    event.stopPropagation();
    const tooltips = MCTooltips[index];
    tooltips.forEach(e => {
      e.remove();
    });
    MCTooltips.splice(index, 1, []);
    MCPoint.clearIndexFeature(index);
    MCFixLine.clearIndexFeature(index);
    MCLineLayer.clearIndexFeature(index);
    MCFillLayer.clearIndexFeature(index);
    el?.removeEventListener('click', delFunc);
    el = null;
  };
  el.addEventListener('click', delFunc);
  MCCurrentTooltips.push(marker);
};

// 全部清除
export const clearAllMC = () => {
  MCTooltips.forEach(e => {
    e.forEach(ee => {
      ee && ee.getElement().click();
    });
  });
};
