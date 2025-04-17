// 绘制圆圈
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

export const handleMarkCycle = () => {
  let _cycleLayerKey = '';
  let _borderLineLayerKey = '';
  let _radiusLineLayerKey = '';
  let _fillLayerKey = '';
  const tooltips = [] as Array<Array<Marker>>; // 历史测量圆圈的tip集合 【【】】
  let currentPoints = [] as Array<Position>; // 当前测量圆圈的半径点位（半径两端端点）集合【】
  let preCurrentPoints = [] as Array<Position>; // 当前测量圆圈（未结束时）的半径起点与结束点（半径两端端点，其中末端点随鼠标移动而改变）集合【】
  let currentTooltips = [] as Array<Marker>; // 当前测量圆圈的tip集合【】
  let pointLayer: CreateCycleLayer; // 历史测量圆圈半径两端端点的图层，features 是多点point [[position[]]]
  let radiusLineLayer: CreateLineLayer; // 历史测量圆圈半径线段的图层，features 是多线段line [[position[], position[]], [position[], position[]]]
  let borderLayer: CreateLineLayer; // 测量圆圈边框图层
  let fillLayer: CreateFillLayer; // 测量圆圈填充图层
  let tooltip: Marker; // 拖拽线指示标签
  let currentRet = [] as number[][]; // 当前测量圆圈的点位（每个圆圈由64个点位组成）
  const tooltipEl = document.createElement('div');
  tooltipEl.setAttribute('class', 'measure-line-result');

  /**
   * 功能入口
   */
  const drawCycle = (
    borderLineLayerKey: string,
    radiusLineLayerKey: string,
    cycleLayerKey: string,
    fillLayerKey: string
  ) => {
    _cycleLayerKey = cycleLayerKey;
    _borderLineLayerKey = borderLineLayerKey;
    _radiusLineLayerKey = radiusLineLayerKey;
    _fillLayerKey = fillLayerKey;

    // 初始化数据、图层
    initMeasureLine();

    // 单击鼠标左键增加测量点
    map.value.on('click', measureCycleLeftClick);

    // 滑动鼠标显示下一个预选测量点的连线距离 tip
    tooltip = new Marker({
      element: tooltipEl,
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
    if (currentPoints.length < 2) {
      measureLineRightClickAtUnfinished();
      return;
    }
    // 取消事件关联
    map.value.off('click', measureCycleLeftClick);
    map.value.off('mousemove', measureMoveLine);
    // 恢复鼠标样式
    map.value.setCursor('default');
    // 移除拖拽线相关
    tooltip.remove();
    // 增加删除tips
    addDeleteTip();
    if (preCurrentPoints.length > currentPoints.length) {
      const index = radiusLineLayer.features.length - 1;
      const newFixLinePoints = computeFixedLinePoints(currentPoints);
      radiusLineLayer.changeIndexFeature(index, newFixLinePoints);
    }
    // 清空缓存数据
    currentPoints = [];
    preCurrentPoints = [];
    currentTooltips = [];
  };

  /**
   * 线段未测量完成时点击右键执行取消
   */
  const measureLineRightClickAtUnfinished = () => {
    const index = tooltips.length - 1 || 0;
    const _tooltips = tooltips[index];
    Array.isArray(_tooltips) &&
      _tooltips.forEach(e => {
        e.remove();
      });
    tooltips.splice(index, 1);

    if (!!pointLayer && Array.isArray(pointLayer.features)) {
      pointLayer.features.splice(index, 1);
      pointLayer.changeFeatures();
      radiusLineLayer.features.splice(index, 1);
      radiusLineLayer.changeFeatures();
      borderLayer.clearIndexFeature(index);
      fillLayer.clearIndexFeature(index);
    }
    tooltip && tooltip.remove();
    // 取消事件关联
    map.value.off('click', measureCycleLeftClick);
    map.value.off('mousemove', measureMoveLine);
    // 恢复鼠标样式
    map.value.setCursor('default');
    // 清空缓存数据
    currentPoints = [];
    preCurrentPoints = [];
    currentTooltips = [];
  };

  /**
   * 初始化数据、图层
   */
  const initMeasureLine = () => {
    if (!pointLayer && !radiusLineLayer) {
      pointLayer = new CreateCycleLayer(
        _cycleLayerKey,
        {
          'circle-color': '#ffffff',
          'circle-radius': 4.5,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ff0000'
        },
        'backgroundLayer'
      );
      map.value.on('mouseenter', _cycleLayerKey, () => {
        map.value.setPaintProperty(
          _cycleLayerKey,
          'circle-stroke-color',
          '#3bb2d0'
        );
        map.value.setCursor('move');
      });
      map.value.on('mouseleave', _cycleLayerKey, () => {
        map.value.setPaintProperty(
          _cycleLayerKey,
          'circle-stroke-color',
          '#ff0000'
        );
        map.value.setCursor('');
      });
      map.value.on('mousedown', _cycleLayerKey, (e: MapMouseEvent) => {
        e.preventDefault();
        // 找出当前点击点位在哪个圆圈上（比较点击点与圆圈半径两端点的距离，找出最短的，确认当前要操作的圆圈以及半径端点）
        const coords = [e.lngLat.lng, e.lngLat.lat];
        const distance = [] as any[];
        pointLayer.features.forEach((a: any, i: number) => {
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
          onPointLayerPointMove(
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

      radiusLineLayer = new CreateLineLayer(
        _radiusLineLayerKey,
        {
          'line-color': '#ff0000',
          'line-width': 2,
          'line-opacity': 0.65
        },
        'backgroundLayer'
      );

      borderLayer = new CreateLineLayer(
        _borderLineLayerKey,
        {
          'line-color': '#ff0000',
          'line-width': 2,
          'line-opacity': 0.65
        },
        'backgroundLayer'
      );
      fillLayer = new CreateFillLayer(
        _fillLayerKey,
        {
          'fill-color': '#ff0000',
          'fill-opacity': 0.15
        },
        'backgroundLayer'
      );
    }
    tooltips.push([] as Array<Marker>);
  };

  /**
   * 鼠标拖拽圆圈半径端点，重新绘制圆圈
   */
  const onPointLayerPointMove = (
    e: MapMouseEvent,
    featuresI: number,
    coordinatesI: number,
    point: [number, number]
  ) => {
    const coords = [e.lngLat.lng, e.lngLat.lat] as [number, number];
    const newPoints = coordinatesI === 0 ? [coords, point] : [point, coords];
    // 更新半径端点图层
    pointLayer.changeIndexFeature(featuresI, newPoints);
    // 更新半径线图层
    const newFixLinePoints = computeFixedLinePoints(newPoints);
    radiusLineLayer.changeIndexFeature(featuresI, newFixLinePoints);
    // 更新圆圈
    const radius = getLengthKM(newPoints);
    currentRet = createGeoJSONCircle(
      newPoints[0] as [number, number],
      radius,
      64
    );
    fillLayer.changeIndexFeature(featuresI, [currentRet]);
    borderLayer.changeIndexFeature(featuresI, [currentRet]);
    // 更新半径提示标签
    tooltips[featuresI][0].setLngLat(newPoints[1]);
    let len: string | number = radius;
    if (len < 1) {
      len = Math.round(len * 1000) + 'm';
    } else {
      len = len.toFixed(2) + 'km';
    }
    tooltips[featuresI][0].getElement().innerText = '半径:' + len;
    // 面积提示标签
    tooltips[featuresI][1].setLngLat(newPoints[0]);
    const _el = tooltips[featuresI][1].getElement().querySelector('label');
    _el && (_el.innerText = '面积:' + getArea(currentRet));
  };

  /**
   * 鼠标左键单击，开启连线点选择功能
   */
  const measureCycleLeftClick = (e: MapMouseEvent) => {
    currentTooltips = tooltips[tooltips.length - 1];
    const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
    getMeasureLineRes(point);
    currentPoints.push(point);
    addPoint();
  };

  /**
   * 获取线段长度标签
   */
  const getMeasureLineRes = (coords: LngLatLike) => {
    if (currentPoints.length <= 0) return;
    const ele = document.createElement('div');
    ele.setAttribute('class', 'measure-line-result');
    const option: MarkerOptions = {
      element: ele,
      anchor: 'left',
      offset: [8, 0]
    };
    ele.innerText = '半径:' + getLength(currentPoints, coords);
    const marker = new Marker(option).setLngLat(coords).addTo(map.value);
    currentTooltips.push(marker);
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
   * 增加 pointLayer 图层点位数据
   */
  const addPoint = () => {
    if (currentPoints.length <= 1) {
      pointLayer.features.push({
        type: 'Feature',
        geometry: {
          type: 'MultiPoint',
          coordinates: [...currentPoints]
        },
        properties: {}
      });
      pointLayer.changeFeatures();
      // 增加固定线段图层数据
      radiusLineLayer.features.push({
        type: 'Feature',
        geometry: {
          type: 'MultiLineString',
          coordinates: []
        }, // [[[],[]], [[],[]]]
        properties: {}
      });
      radiusLineLayer.changeFeatures();
      fillLayer.features.push({
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: []
        },
        properties: {}
      });
      borderLayer.features.push({
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: []
        },
        properties: {}
      });
    } else {
      const index = pointLayer.features.length - 1;
      pointLayer.changeIndexFeature(index, [...currentPoints]);
      const newFixLinePoints = computeFixedLinePoints(currentPoints);
      radiusLineLayer.changeIndexFeature(index, newFixLinePoints);
      measureCycleRightClick();
      map.value.off('contextmenu', measureCycleRightClick);
    }
  };

  /**
   * 显示拖拽线
   */
  const measureMoveLine = (e: MapMouseEvent) => {
    const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
    if (currentPoints.length > 0) {
      const index = radiusLineLayer.features.length - 1;
      preCurrentPoints = [...currentPoints, point];
      const newFixLinePoints = computeFixedLinePoints(preCurrentPoints);
      tooltipEl.innerText = '半径:' + getLength(currentPoints, point);
      radiusLineLayer.changeIndexFeature(index, newFixLinePoints);

      // 绘制圆圈
      const radius = getLengthKM(preCurrentPoints);
      currentRet = createGeoJSONCircle(
        currentPoints[0] as [number, number],
        radius,
        64
      );
      fillLayer.changeIndexFeature(index, [currentRet]);
      borderLayer.changeIndexFeature(index, [currentRet]);
    } else {
      tooltipEl.innerText = '点击左键开始测量，右键结束测量';
    }
    tooltip.setLngLat(point);
  };

  /**
   * 测量结束，增加删除用的tip
   */
  const addDeleteTip = () => {
    // 创建 tip
    const startPoint = currentPoints[0] as LngLatLike;
    let el: HTMLDivElement | null = document.createElement('div');
    el.setAttribute('class', 'measure-line-close');
    el.innerHTML = `
    <label>面积: ${getArea(currentRet)} </label>
    <span style="margin-left: 5px;line-height: 8px;">
      <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#close-one-gddcimmp"></use></svg>
    </span>
  `;
    const option: MarkerOptions = {
      element: el,
      anchor: 'top',
      offset: [0, 10]
    };
    const marker = new Marker(option).setLngLat(startPoint).addTo(map.value);

    // 绑定删除事件
    const index = tooltips.length - 1;
    const delFunc = (event: Event) => {
      event.stopPropagation();
      const _tooltips = tooltips[index];
      _tooltips.forEach(e => {
        e.remove();
      });
      tooltips.splice(index, 1, []);
      pointLayer.clearIndexFeature(index);
      radiusLineLayer.clearIndexFeature(index);
      borderLayer.clearIndexFeature(index);
      fillLayer.clearIndexFeature(index);
      el?.querySelector('span')?.removeEventListener('click', delFunc);
      el = null;
    };
    el.querySelector('span')?.addEventListener('click', delFunc);
    currentTooltips.push(marker);
  };

  // 全部清除
  const clearAllCycle = () => {
    tooltips.forEach(e => {
      e.forEach(ee => {
        ee && ee.getElement().querySelector('span')?.click();
      });
    });
  };

  return {
    drawCycle,
    clearAllCycle
  };
};
