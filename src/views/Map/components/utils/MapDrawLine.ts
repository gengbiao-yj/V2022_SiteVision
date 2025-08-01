// 绘制线段
/* eslint-disable */
import { map, CreateLineLayer, CreateCycleLayer } from '@/views/Map/utils';
import { getLength } from '@/utils';
import { MapMouseEvent, MarkerOptions, LngLatLike, Marker } from 'mapbox-gl';
import { Position } from 'geojson';
import { Ref } from 'vue';

export const handleMarkLine = () => {
  let _cycleLayerKey = '';
  let _showCleanTag = true;
  let _lineLayerKey = '';
  let _lineStyleByProp = false; // 是否根据属性值显示线段样式
  const tooltips = ref([]) as Ref<Array<Array<Marker>>>; // 历史测量线的tip集合 【【】】
  let currentPoints = [] as Array<Position>; // 当前测量线段的点位集合【】
  let preCurrentPoints = [] as Array<Position>; // 当前测量线段的已选点位与预选点位集合【】
  let currentTooltips = [] as Array<Marker>; // 当前测量线段的tip集合【】
  let point: CreateCycleLayer;
  const fixLine = ref({
    drawing: false
  }) as Ref<CreateLineLayer>;
  let tooltip: Marker; // 拖拽线指示标签
  const tooltipEl = document.createElement('div');
  tooltipEl.setAttribute('class', 'measure-line-result');
  /**
   * 功能入口
   */
  const drawLine = (
    lineLayerKey: string,
    cycleLayerKey: string,
    lineStyleByProp = false,
    showCleanTag = true
  ) => {
    _lineStyleByProp = lineStyleByProp;
    _lineLayerKey = lineLayerKey;
    _cycleLayerKey = cycleLayerKey;
    _showCleanTag = showCleanTag;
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
    map.value.once('contextmenu', handleCompletedDrawLine);
  };

  /**
   * 线段未测量完成时点击右键执行取消
   */
  const measureLineRightClickAtUnfinished = () => {
    const index = tooltips.value.length - 1 || 0;
    const _tooltips = tooltips.value[index];
    Array.isArray(_tooltips) &&
      _tooltips.forEach(e => {
        e.remove();
      });
    tooltips.value.splice(index, 1);

    if (!!point && Array.isArray(point.features)) {
      point.features.splice(index, 1);
      point.changeFeatures();
      fixLine.value.features.splice(index, 1);
      fixLine.value.changeFeatures();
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
    if (!point) {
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
        'line-color': ['get', 'color'],
        'line-width': ['get', 'width'],
        'line-dasharray': ['get', 'dasharray']
      } as any;
      fixLine.value = new CreateLineLayer(
        _lineLayerKey,
        _lineStyleByProp ? linePaintByProp : linePaint,
        'backgroundLayer'
      );
      map.value.on('mouseenter', _lineLayerKey, () => {
        map.value.setCursor('pointer');
      });
      map.value.on('mouseleave', _lineLayerKey, () => {
        map.value.setCursor('');
      });
    }
    fixLine.value.drawing = true; // 绘制状态
    tooltips.value.push([] as Array<Marker>);
  };

  /**
   * 取消执行
   */
  const handleCancelDrawLine = () => {
    fixLine.value.drawing = false; // 绘制状态
    if (tooltips.value.length) {
      const i = tooltips.value.length - 1;
      if (Array.isArray(tooltips.value[i]) && tooltips.value[i].length === 0)
        tooltips.value.pop();
    }
    map.value.off('click', measureLineLeftClick);
    map.value.off('mousemove', measureMoveLine);
    map.value.off('contextmenu', handleCompletedDrawLine);
    tooltip && tooltip.remove();
  };

  /**
   * 完成执行
   */
  const handleCompletedDrawLine = () => {
    if (currentPoints.length < 2) {
      measureLineRightClickAtUnfinished();
      fixLine.value.drawing = false;
      return;
    }
    // 取消事件关联
    map.value.off('click', measureLineLeftClick);
    map.value.off('mousemove', measureMoveLine);
    // 恢复鼠标样式
    map.value.setCursor('default');
    // 移除拖拽线相关
    tooltip && tooltip.remove();
    // 增加删除tips
    addDeleteTip();
    if (preCurrentPoints.length > currentPoints.length) {
      const index = fixLine.value.features.length - 1;
      const newFixLinePoints = computeFixedLinePoints(currentPoints);
      fixLine.value.changeIndexFeature(index, newFixLinePoints);
    }
    const index = fixLine.value.features.length - 1;
    const feature = fixLine.value.features[index];
    if ('coordinates' in feature.geometry) {
      window.parent.postMessage(
        {
          origin: 'SitesVision',
          type: 'line',
          coordinates: JSON.parse(
            JSON.stringify(feature.geometry.coordinates || [])
          )
        },
        '*'
      );
    }
    // 清空缓存数据 geometry.coordinates
    currentPoints = [];
    preCurrentPoints = [];
    currentTooltips = [];
    fixLine.value.drawing = false;
  };

  /**
   * 鼠标左键单击，开启连线点选择功能
   */
  const measureLineLeftClick = (e: MapMouseEvent) => {
    currentTooltips = tooltips.value[tooltips.value.length - 1];
    const _point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
    getMeasureLineRes(_point);
    currentPoints.push(_point);
    addPoint({
      color: '#ff0000',
      width: 4,
      dasharray: []
    });
  };

  /**
   * 获取线段长度标签
   */
  const getMeasureLineRes = (coords: LngLatLike, showDisatnce = true) => {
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
    ele.style.display = showDisatnce ? '' : 'none';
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
  const addPoint = (properties = {}) => {
    if (currentPoints.length <= 1) {
      point.features.push({
        type: 'Feature',
        geometry: {
          type: 'MultiPoint',
          coordinates: [...currentPoints]
        },
        properties
      });
      point.changeFeatures();
      // 增加固定线段图层数据
      fixLine.value.features.push({
        id: Date.now(),
        type: 'Feature',
        geometry: {
          type: 'MultiLineString',
          coordinates: []
        },
        properties
      });
      fixLine.value.changeFeatures();
    } else {
      const index = point.features.length - 1;
      point.changeIndexFeature(index, [...currentPoints]);
      const newFixLinePoints = computeFixedLinePoints(currentPoints);
      fixLine.value.changeIndexFeature(index, newFixLinePoints);
    }
  };

  /**
   * 显示拖拽线
   */
  const measureMoveLine = (e: MapMouseEvent) => {
    const _point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
    if (currentPoints.length > 0) {
      const index = fixLine.value.features.length - 1;
      preCurrentPoints = [...currentPoints, _point];
      const newFixLinePoints = computeFixedLinePoints(preCurrentPoints);
      tooltipEl.innerText = 'L：' + getLength(currentPoints, _point);
      fixLine.value.changeIndexFeature(index, newFixLinePoints);
    } else {
      tooltipEl.innerText = '点击左键开始，右键结束';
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
    el.style.display = `${_showCleanTag ? 'block' : 'none'}`;
    el.innerHTML = `<svg class="icon svg-15" aria-hidden="true" style="color: red;"><use href="#clear-gnkeo1f3"></use></svg>`;
    const option: MarkerOptions = {
      element: el,
      anchor: 'top',
      offset: [0, 10]
    };
    const marker = new Marker(option).setLngLat(endPoint).addTo(map.value);

    // 绑定删除事件
    const index = tooltips.value.length - 1;
    const delFunc = (event: Event) => {
      event.stopPropagation();
      const _tooltips = tooltips.value[index];
      _tooltips.forEach(e => {
        e.remove();
      });
      // @ts-ignore
      tooltips.value.splice(index, 1, null);
      point.clearIndexFeature(index);
      fixLine.value.clearIndexFeature(index);
      el?.removeEventListener('click', delFunc);
      el = null;
    };
    el.addEventListener('click', delFunc);
    currentTooltips.push(marker);
  };

  // 由线段坐标点绘制图层
  const drawLineByCoordinates = (
    lineLayerKey: string,
    cycleLayerKey: string,
    lineStyleByProp = false,
    coordinates: Position[][],
    properties = { styleJson: { showDistance: true } },
    showCleanTag = true
  ) => {
    _lineStyleByProp = lineStyleByProp;
    _lineLayerKey = lineLayerKey;
    _cycleLayerKey = cycleLayerKey;
    _showCleanTag = showCleanTag;

    initMeasureLine();

    const pointList = [];
    pointList.push(coordinates[0][0]);
    pointList.push(coordinates[0][1]);
    coordinates.forEach((e, i) => {
      if (i >= 1) {
        pointList.push(e[1]);
      }
    });

    pointList.forEach((a: any) => {
      currentTooltips = tooltips.value[tooltips.value.length - 1];
      const _point = a;
      getMeasureLineRes(_point, properties.styleJson.showDistance);
      currentPoints.push(_point);
      addPoint(properties);
    });

    // 取消事件关联
    map.value.off('click', measureLineLeftClick);
    map.value.off('mousemove', measureMoveLine);
    // 恢复鼠标样式
    map.value.setCursor('default');
    // 增加删除tips
    addDeleteTip();
    if (preCurrentPoints.length > currentPoints.length) {
      const index = fixLine.value.features.length - 1;
      const newFixLinePoints = computeFixedLinePoints(currentPoints);
      fixLine.value.changeIndexFeature(index, newFixLinePoints);
    }
    // 清空缓存数据
    currentPoints = [];
    preCurrentPoints = [];
    currentTooltips = [];
    fixLine.value.drawing = false;
  };

  // 全部清除
  const clearAllLine = () => {
    tooltips.value.forEach(e => {
      Array.isArray(e) &&
        e.forEach(ee => {
          ee && ee.getElement().click();
        });
    });
  };

  return {
    drawLine,
    handleCancelDrawLine,
    clearAllLine,
    fixLine,
    lineTooltips: tooltips,
    drawLineByCoordinates
  };
};
