// 绘制线段
import { map, CreateLineLayer, CreateCycleLayer } from '@/views/Map/utils';
import { getLength } from '@/utils';
import { MapMouseEvent, MarkerOptions, LngLatLike, Marker } from 'mapbox-gl';
import { Position } from 'geojson';

export const handleMarkLine = () => {
  let _cycleLayerKey = '';
  let _lineLayerKey = '';
  const tooltips = [] as Array<Array<Marker>>; // 历史测量线的tip集合 【【】】
  let currentPoints = [] as Array<Position>; // 当前测量线段的点位集合【】
  let preCurrentPoints = [] as Array<Position>; // 当前测量线段的已选点位与预选点位集合【】
  let currentTooltips = [] as Array<Marker>; // 当前测量线段的tip集合【】
  let point: CreateCycleLayer;
  let fixLine: CreateLineLayer;
  let tooltip: Marker; // 拖拽线指示标签
  const tooltipEl = document.createElement('div');
  tooltipEl.setAttribute('class', 'measure-line-result');
  /**
   * 功能入口
   */
  const drawLine = (lineLayerKey: string, cycleLayerKey: string) => {
    _lineLayerKey = lineLayerKey;
    _cycleLayerKey = cycleLayerKey;
    // 初始化数据、图层
    initMeasureLine();

    // 单击鼠标左键增加测量点
    map.value.on('click', measureLineLeftClick);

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
    map.value.once('contextmenu', () => {
      if (currentPoints.length < 2) {
        measureLineRightClickAtUnfinished();
        return;
      }
      // 取消事件关联
      map.value.off('click', measureLineLeftClick);
      map.value.off('mousemove', measureMoveLine);
      // 恢复鼠标样式
      map.value.setCursor('default');
      // 移除拖拽线相关
      tooltip.remove();
      // 增加删除tips
      addDeleteTip();
      if (preCurrentPoints.length > currentPoints.length) {
        const index = fixLine.features.length - 1;
        const newFixLinePoints = computeFixedLinePoints(currentPoints);
        fixLine.changeIndexFeature(index, newFixLinePoints);
      }
      // 清空缓存数据
      currentPoints = [];
      preCurrentPoints = [];
      currentTooltips = [];
    });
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

    if (!!point && Array.isArray(point.features)) {
      point.features.splice(index, 1);
      point.changeFeatures();
      fixLine.features.splice(index, 1);
      fixLine.changeFeatures();
    }
    tooltip && tooltip.remove();
    // 取消事件关联
    map.value.off('click', measureLineLeftClick);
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
    if (!point && !fixLine) {
      point = new CreateCycleLayer(
        _cycleLayerKey,
        {
          'circle-color': '#ffffff',
          'circle-radius': 4.5,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ff0000'
        },
        'backgroundLayer'
      );

      fixLine = new CreateLineLayer(
        _lineLayerKey,
        {
          'line-color': '#ff0000',
          'line-width': 2,
          'line-opacity': 0.65
        },
        'backgroundLayer'
      );
    }
    tooltips.push([] as Array<Marker>);
  };

  /**
   * 鼠标左键单击，开启连线点选择功能
   */
  const measureLineLeftClick = (e: MapMouseEvent) => {
    currentTooltips = tooltips[tooltips.length - 1];
    const _point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
    getMeasureLineRes(_point);
    currentPoints.push(_point);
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
      currentPoints.length === 0
        ? 'start'
        : 'L：' + getLength(currentPoints, coords);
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
   * 增加 MLPoint 图层点位数据
   */
  const addPoint = () => {
    if (currentPoints.length <= 1) {
      point.features.push({
        type: 'Feature',
        geometry: {
          type: 'MultiPoint',
          coordinates: [...currentPoints]
        },
        properties: {}
      });
      point.changeFeatures();
      // 增加固定线段图层数据
      fixLine.features.push({
        type: 'Feature',
        geometry: {
          type: 'MultiLineString',
          coordinates: []
        },
        properties: {}
      });
      fixLine.changeFeatures();
    } else {
      const index = point.features.length - 1;
      point.changeIndexFeature(index, [...currentPoints]);
      const newFixLinePoints = computeFixedLinePoints(currentPoints);
      fixLine.changeIndexFeature(index, newFixLinePoints);
    }
  };

  /**
   * 显示拖拽线
   */
  const measureMoveLine = (e: MapMouseEvent) => {
    const _point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
    if (currentPoints.length > 0) {
      const index = fixLine.features.length - 1;
      preCurrentPoints = [...currentPoints, _point];
      const newFixLinePoints = computeFixedLinePoints(preCurrentPoints);
      tooltipEl.innerText = 'L：' + getLength(currentPoints, _point);
      fixLine.changeIndexFeature(index, newFixLinePoints);
    } else {
      tooltipEl.innerText = '点击左键开始测量，右键结束测量';
    }
    tooltip.setLngLat(_point);
  };

  /**
   * 测量结束，增加删除用的tip
   */
  const addDeleteTip = () => {
    // 创建 tip
    const endPoint = currentPoints[currentPoints.length - 1] as LngLatLike;
    let el: HTMLDivElement | null = document.createElement('div');
    el.setAttribute('class', 'measure-line-close');
    el.innerHTML =
      '<svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#close-one-gddcimmp"></use></svg>';
    const option: MarkerOptions = {
      element: el,
      anchor: 'top',
      offset: [0, 10]
    };
    const marker = new Marker(option).setLngLat(endPoint).addTo(map.value);

    // 绑定删除事件
    const index = tooltips.length - 1;
    const delFunc = (event: Event) => {
      event.stopPropagation();
      const _tooltips = tooltips[index];
      _tooltips.forEach(e => {
        e.remove();
      });
      tooltips.splice(index, 1, []);
      point.clearIndexFeature(index);
      fixLine.clearIndexFeature(index);
      el?.removeEventListener('click', delFunc);
      el = null;
    };
    el.addEventListener('click', delFunc);
    currentTooltips.push(marker);
  };

  // 全部清除
  const clearAllLine = () => {
    tooltips.forEach(e => {
      e.forEach(ee => {
        ee && ee.getElement().click();
      });
    });
  };

  return {
    drawLine,
    clearAllLine
  };
};
