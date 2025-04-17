// 绘制多边形
import { Position } from 'geojson';
import {
  CreateCycleLayer,
  CreateFillLayer,
  CreateLineLayer,
  map
} from '@/views/Map/utils';
import { LngLatLike, MapMouseEvent, Marker, MarkerOptions } from 'mapbox-gl';
import { getArea } from '@/utils';

export const handleMarkPolygon = () => {
  let _cycleLayerKey = '';
  let _borderLineLayerKey = '';
  let _fillLayerKey = '';
  let points = [] as Position[]; // 本次测量采集点集合
  let ppPosition = [] as Position[][];
  let pointLayer: CreateCycleLayer; // 面积测量点位图层
  let borderLayer: CreateLineLayer; // 面积测量边框图层
  let fillLayer: CreateFillLayer; // 面积测量填充图层
  let tooltip: Marker; // 指示标签
  const tooltipEl = document.createElement('div');
  tooltipEl.setAttribute('class', 'measure-line-result');

  // 左键采集本次测量所需点位
  const measureAreaLeftClick = (e: MapMouseEvent) => {
    points.push([e.lngLat.lng, e.lngLat.lat]);
    ppPosition = [[...points, points[0]]];
    if (points.length === 1) {
      pointLayer.features.push({
        type: 'Feature',
        geometry: {
          type: 'MultiPoint',
          coordinates: points
        },
        properties: {}
      });
      borderLayer.features.push({
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: ppPosition
        },
        properties: {}
      });
      fillLayer.features.push({
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: ppPosition
        },
        properties: {}
      });
      pointLayer.changeFeatures();
      borderLayer.changeFeatures();
      fillLayer.changeFeatures();
    } else {
      const index = pointLayer.features.length - 1;
      pointLayer.changeIndexFeature(index, points);
      borderLayer.changeIndexFeature(index, ppPosition);
      fillLayer.changeIndexFeature(index, ppPosition);
    }
  };

  // 右键结束测量
  const measureAreaRightClick = () => {
    if (points.length < 3) {
      measureAreaRightClickAtUnfinished();
      return;
    }
    // 消除动态更新的点
    const index = fillLayer.features.length - 1;
    fillLayer.changeIndexFeature(index, ppPosition);
    tooltip.remove();
    getMARes();

    points = [] as Position[]; // 本次测量采集点集合
    ppPosition = [] as Position[][]; // 本次测量采集点集合
    map.value.off('click', measureAreaLeftClick);
    map.value.off('mousemove', measureMoveArea);
    map.value.setCursor('default');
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
      tooltipEl.innerText = '点击左键开始测量，右键结束测量';
    } else if (points.length < 3) {
      tooltipEl.innerText = '请继续点击选取坐标点';
    } else {
      const fillMovePoints = [[...points, point, points[0]]];
      const index = fillLayer.features.length - 1;
      fillLayer.changeIndexFeature(index, fillMovePoints);
      const area = getArea(points, point);
      tooltipEl.innerText = `面积:${area} - 【右键结束测量】`;
    }
    tooltip.setLngLat(point);
  };

  // 结束测量，增加面积结果以及删除tip
  const resTips: Array<Marker | null> = [];
  const getMARes = () => {
    // 增加 tip
    const endPoint = points[points.length - 1] as LngLatLike;
    let el: HTMLDivElement | null = document.createElement('div');
    el.setAttribute('class', 'measure-area-close');
    el.innerHTML = `面积: ${getArea(
      points
    )} <span style="margin-left: 5px;line-height: 8px;">
          <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#close-one-gddcimmp"></use></svg>
        </span>`;
    const option: MarkerOptions = {
      element: el,
      anchor: 'top',
      offset: [0, 10]
    };
    const marker = new Marker(option).setLngLat(endPoint).addTo(map.value);
    resTips.push(marker);

    // 删除事件
    const index = resTips.length - 1;
    const delFnc = (event: Event) => {
      event.stopPropagation();
      // 删除结果 tip
      const delMarker = resTips[index];
      delMarker?.remove();
      resTips.splice(index, 1, null);
      // 删除对应图层数据
      pointLayer.clearIndexFeature(index);
      borderLayer.clearIndexFeature(index);
      fillLayer.clearIndexFeature(index);
      el?.querySelector('span')?.removeEventListener('click', delFnc);
      el = null;
    };
    el.querySelector('span')?.addEventListener('click', delFnc);
  };

  // 执行入口
  const drawPolygon = (
    borderLineLayerKey: string,
    cycleLayerKey: string,
    fillLayerKey: string
  ) => {
    _cycleLayerKey = cycleLayerKey;
    _borderLineLayerKey = borderLineLayerKey;
    _fillLayerKey = fillLayerKey;
    // 新建图层
    if (!pointLayer && !borderLayer && !fillLayer) {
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
    tooltip = new Marker({
      element: tooltipEl,
      anchor: 'left',
      offset: [8, 0]
    })
      .setLngLat([0, 0])
      .addTo(map.value);
    map.value.on('mousemove', measureMoveArea);
    map.value.on('click', measureAreaLeftClick);
    map.value.once('contextmenu', measureAreaRightClick);
  };

  // 全部清除
  const clearAllPolygon = () => {
    resTips.forEach(e => {
      e && e.getElement().querySelector('span')?.click();
    });
  };

  return {
    drawPolygon,
    clearAllPolygon
  };
};
