// 绘制多边形
/* eslint-disable */
import { Position } from 'geojson';
import {
  CreateCycleLayer,
  CreateFillLayer,
  CreateLineLayer,
  map
} from '@/views/Map/utils';
import { LngLatLike, MapMouseEvent, Marker, MarkerOptions } from 'mapbox-gl';
import { getArea } from '@/utils';
import { Ref } from 'vue';

export const handleMarkPolygon = () => {
  let _cycleLayerKey = '';
  let _borderLineLayerKey = '';
  let _fillLayerKey = '';
  let _showCleanTag = true;
  let _polygonStyleByProp = false; // 是否根据属性值显示样式
  let points = [] as Position[]; // 本次测量采集点集合
  let ppPosition = [] as Position[][];
  let pointLayer: CreateCycleLayer; // 面积测量点位图层
  const borderLayer = ref<CreateLineLayer>() as Ref<CreateLineLayer>; // 面积测量边框图层
  const fillLayer = ref(<CreateFillLayer>{
    drawing: false
  }) as Ref<CreateFillLayer>; // 面积测量填充图层
  let tooltip: Marker; // 指示标签
  const tooltipEl = document.createElement('div');
  tooltipEl.setAttribute('class', 'measure-line-result');

  // 左键采集本次测量所需点位
  const measureAreaLeftClick = (e: MapMouseEvent) => {
    points.push([e.lngLat.lng, e.lngLat.lat]);
    ppPosition = [[...points, points[0]]];
    addPoint(
      {
        fillColor: 'rgba(255,0,0,0.15)'
      },
      {
        lineColor: '#ff0000',
        width: 4,
        dasharray: []
      }
    );
  };

  const addPoint = (fillLayerProp = {}, lineLayerProp = {}) => {
    if (points.length === 1) {
      pointLayer.features.push({
        type: 'Feature',
        geometry: {
          type: 'MultiPoint',
          coordinates: points
        },
        properties: {}
      });
      borderLayer.value.features.push({
        id: Date.now(),
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: ppPosition
        },
        properties: lineLayerProp
      });
      fillLayer.value.features.push({
        id: Date.now(),
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: ppPosition
        },
        properties: fillLayerProp
      });
      pointLayer.changeFeatures();
      borderLayer.value.changeFeatures();
      fillLayer.value.changeFeatures();
    } else {
      const index = pointLayer.features.length - 1;
      pointLayer.changeIndexFeature(index, points);
      borderLayer.value.changeIndexFeature(index, ppPosition);
      fillLayer.value.changeIndexFeature(index, ppPosition);
    }
  };

  /**
   * 取消执行
   */
  const handleCancelDrawPolygon = () => {
    tooltip && tooltip.remove();
    fillLayer.value.drawing = false; // 绘制状态
    map.value.off('mousemove', measureMoveArea);
    map.value.off('click', measureAreaLeftClick);
    map.value.off('contextmenu', handleComputedDrawPolygon);
  };

  // 右键完成测量
  const handleComputedDrawPolygon = () => {
    if (points.length < 3) {
      measureAreaRightClickAtUnfinished();
      fillLayer.value.drawing = false; // 绘制状态
      return;
    }
    // 消除动态更新的点
    const index = fillLayer.value.features.length - 1;
    fillLayer.value.changeIndexFeature(index, ppPosition);
    tooltip && tooltip.remove();
    getMARes(true);

    const feature = fillLayer.value.features[index];
    if ('coordinates' in feature.geometry) {
      window.parent.postMessage(
        {
          origin: 'SitesVision',
          type: 'polygon',
          coordinates: JSON.parse(
            JSON.stringify(feature.geometry.coordinates || [])
          )
        },
        '*'
      );
    }

    points = [] as Position[]; // 本次测量采集点集合
    ppPosition = [] as Position[][]; // 本次测量采集点集合
    map.value.off('click', measureAreaLeftClick);
    map.value.off('mousemove', measureMoveArea);
    map.value.setCursor('default');
    fillLayer.value.drawing = false; // 绘制状态
  };

  /*
   * 测量面积未结束时，点击右键取消
   */
  const measureAreaRightClickAtUnfinished = () => {
    points = [] as Position[]; // 本次测量采集点集合
    ppPosition = [] as Position[][]; // 本次测量采集点集合
    tooltip && tooltip.remove();
    if (!!pointLayer && Array.isArray(pointLayer.features)) {
      const index = pointLayer.features.length - 1;
      pointLayer.features.splice(index, 1);
      pointLayer.changeFeatures();
    }
    map.value.off('click', measureAreaLeftClick);
    map.value.off('mousemove', measureMoveArea);
    map.value.setCursor('default');
  };

  // 鼠标拖动动态变更测量面积
  const measureMoveArea = (e: MapMouseEvent) => {
    const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
    if (points.length < 1) {
      tooltipEl.innerText = '点击左键开始，右键结束';
    } else if (points.length < 3) {
      tooltipEl.innerText = '请继续点击选取坐标点';
    } else {
      const fillMovePoints = [[...points, point, points[0]]];
      const index = fillLayer.value.features.length - 1;
      fillLayer.value.changeIndexFeature(index, fillMovePoints);
      const area = getArea(points, point);
      tooltipEl.innerText = `面积:${area} - 【右键结束测量】`;
    }
    tooltip.setLngLat(point);
  };

  // 结束测量，增加面积结果以及删除tip
  const resTips = ref([]) as Ref<Array<Marker | null>>;
  const getMARes = (showArea = true) => {
    // 增加 tip
    const endPoint = points[points.length - 1] as LngLatLike;
    let el: HTMLDivElement | null = document.createElement('div');
    el.setAttribute('class', 'measure-area-close');
    el.innerHTML = `面积: ${getArea(
      points
    )} <span style="margin-left: 5px;line-height: 8px;display: ${
      _showCleanTag ? 'block' : 'none'
    }">
          <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#clear-gnkeo1f3"></use></svg>
        </span>`;
    el.style.display = showArea ? '' : 'none';
    const option: MarkerOptions = {
      element: el,
      anchor: 'top',
      offset: [0, 10]
    };
    const marker = new Marker(option).setLngLat(endPoint).addTo(map.value);
    resTips.value.push(marker);

    // 删除事件
    const index = resTips.value.length - 1;
    const delFnc = (event: Event) => {
      event.stopPropagation();
      // 删除结果 tip
      const delMarker = resTips.value[index];
      delMarker?.remove();
      resTips.value.splice(index, 1, null);
      // 删除对应图层数据
      pointLayer.clearIndexFeature(index);
      borderLayer.value.clearIndexFeature(index);
      fillLayer.value.clearIndexFeature(index);
      el?.querySelector('span')?.removeEventListener('click', delFnc);
      el = null;
    };
    el.querySelector('span')?.addEventListener('click', delFnc);
  };

  const initPolygon = () => {
    // 新建图层
    if (!pointLayer && !borderLayer.value) {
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
      borderLayer.value = new CreateLineLayer(
        _borderLineLayerKey,
        _polygonStyleByProp ? linePaintByProp : linePaint,
        'backgroundLayer'
      );
      fillLayer.value = new CreateFillLayer(
        _fillLayerKey,
        _polygonStyleByProp ? fillPaintByProp : fillPaint,
        'backgroundLayer'
      );

      map.value.on('mouseenter', _fillLayerKey, () => {
        map.value.setCursor('pointer');
      });
      map.value.on('mouseleave', _fillLayerKey, () => {
        map.value.setCursor('');
      });
    }
    fillLayer.value.drawing = true; // 绘制状态
  };

  // 执行入口
  const drawPolygon = (
    borderLineLayerKey: string,
    cycleLayerKey: string,
    fillLayerKey: string,
    polygonStyleByProp = false,
    showCleanTag = true
  ) => {
    _polygonStyleByProp = polygonStyleByProp;
    _cycleLayerKey = cycleLayerKey;
    _borderLineLayerKey = borderLineLayerKey;
    _fillLayerKey = fillLayerKey;
    _showCleanTag = showCleanTag;
    initPolygon();
    tooltip = new Marker({
      element: tooltipEl,
      anchor: 'left',
      offset: [8, 0]
    })
      .setLngLat([0, 0])
      .addTo(map.value);
    map.value.on('mousemove', measureMoveArea);
    map.value.on('click', measureAreaLeftClick);
    map.value.once('contextmenu', handleComputedDrawPolygon);
  };

  // 由坐标点绘制图层
  const drawPolygonByPoints = (
    borderLineLayerKey: string,
    cycleLayerKey: string,
    fillLayerKey: string,
    polygonStyleByProp = false,
    coordinates: Position[][],
    fillLayerProp = { styleJson: { showArea: true } },
    lineLayerProp = { styleJson: { showArea: true } },
    showCleanTag = true
  ) => {
    _polygonStyleByProp = polygonStyleByProp;
    _cycleLayerKey = cycleLayerKey;
    _borderLineLayerKey = borderLineLayerKey;
    _fillLayerKey = fillLayerKey;
    _showCleanTag = showCleanTag;

    initPolygon();

    coordinates[0].forEach((a: any) => {
      points.push(a);
      ppPosition = [[...points, points[0]]];
      addPoint(fillLayerProp, lineLayerProp);
    });
    // 消除动态更新的点
    const index = fillLayer.value.features.length - 1;
    fillLayer.value.changeIndexFeature(index, ppPosition);
    getMARes(fillLayerProp.styleJson.showArea);

    points = [] as Position[]; // 本次测量采集点集合
    ppPosition = [] as Position[][]; // 本次测量采集点集合
    map.value.off('click', measureAreaLeftClick);
    map.value.off('mousemove', measureMoveArea);
    map.value.setCursor('default');
    fillLayer.value.drawing = false; // 绘制状态
  };

  // 全部清除
  const clearAllPolygon = () => {
    resTips.value.forEach(e => {
      e && e.getElement().querySelector('span')?.click();
    });
  };

  return {
    drawPolygon,
    handleCancelDrawPolygon,
    clearAllPolygon,
    polygonFillLayer: fillLayer,
    polygonBorderLayer: borderLayer,
    polygonTips: resTips,
    drawPolygonByPoints
  };
};
