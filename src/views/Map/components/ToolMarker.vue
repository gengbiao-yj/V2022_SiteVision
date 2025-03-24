<!-- 组件：标注点位、线段、多边形 -->
<script setup lang="ts">
import {
  map,
  CreateLineLayer,
  CreateCycleLayer,
  CreateFillLayer,
  CreateImgMarkerLayer,
  layerCollection,
  MPPointInfoDrawer,
  pointInfoDrawer,
  pointFeature
} from '@/views/Map/utils';
import { getLength, getArea } from '@/utils';
import { MapMouseEvent, MarkerOptions, LngLatLike, Marker } from 'mapbox-gl';
import { Position } from 'geojson';
import SvDrawer from '@comps/PublicGlobal/SvDrawer.vue';
import CreatePointLayerItem from '@/views/Map/components/CreatePointLayerItem.vue';

const emit = defineEmits(['close']);

const marker = ref<'1' | '2' | '3' | '4'>('4'); // 标注工具类别：1- 标注线段 2- 标注多边形 4- 标注点位 4- 初始状态

/**
 * 选择标注工具
 */
const selectMarker = () => {
  map.value.setCursor('crosshair');
  if (marker.value === '1') {
    markerLine();
  } else if (marker.value === '2') {
    markerPolygon();
  } else if (marker.value === '3') {
    markerPoint();
  }
};

/*  标注点位
------------------------------------------------ */
const MPTooltips = [] as Array<Marker | null>; // 历史标注点的tip集合 【【】】
let MPTooltip: Marker; // 指示标签
let MPPoint: CreateImgMarkerLayer;
const MPTooltipEl = document.createElement('div');
MPTooltipEl.setAttribute('class', 'measure-line-result');
const MPpointFeature = ref<any>({});
/**
 * 功能入口
 */
const markerPoint = () => {
  // 初始化数据、图层
  if (!MPPoint) {
    MPPoint = new CreateImgMarkerLayer(
      'MPPointLayer',
      { 'icon-opacity': 1 },
      require('@/assets/img/map/markerPoint.png'),
      0.5
    );
    map.value.on('mouseenter', ['MPPointLayer'], () => {
      map.value.setCursor('pointer');
    });
    map.value.on('mouseleave', ['MPPointLayer'], () => {
      map.value.setCursor('');
    });
    // 点击打开点位标记，信息录入弹窗
    map.value.on('click', 'MPPointLayer', (e: any) => {
      MPpointFeature.value = e.features[0];
      !MPPointInfoDrawer.value && (MPPointInfoDrawer.value = true);
      pointInfoDrawer.value = false; // 关闭点位详情弹窗
    });
  }

  // 单击鼠标左键增加标注点
  map.value.on('click', markerPointClick);

  // 单击鼠标右键关闭标注功能
  map.value.once('contextmenu', () => {
    // 取消事件关联
    map.value.off('click', markerPointClick);
    map.value.off('mousemove', markerMovePointerTip);
    // 恢复鼠标样式
    map.value.setCursor('default');
    // 移除拖拽线相关
    MPTooltip.remove();
  });

  // 滑动鼠标显示下一个预选标注点的连线距离 tip
  MPTooltip = new Marker({
    element: MPTooltipEl,
    anchor: 'left',
    offset: [8, 0]
  })
    .setLngLat([0, 0])
    .addTo(map.value);
  map.value.on('mousemove', markerMovePointerTip);
};

// 鼠标移动更新点位标注提示标签
const markerMovePointerTip = (e: MapMouseEvent) => {
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  MPTooltipEl.innerText = '点击左键标注(默认连续标注)，右键结束标注';
  MPTooltip.setLngLat(point);
};

// 鼠标点击地图创建点位标注
const markerPointClick = (e: MapMouseEvent) => {
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  MPPoint?.features.push({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: point
    },
    properties: {
      id: Date.now(),
      avg: 10,
      layerType: 10
    }
  });
  MPPoint?.changeFeatures();

  // 创建删除图标
  let el: HTMLDivElement | null = document.createElement('div');
  el.setAttribute('class', 'measure-area-close font-13-500');
  el.innerText = `x`;
  const option: MarkerOptions = {
    element: el,
    anchor: 'top',
    offset: [0, 10]
  };
  const marker = new Marker(option).setLngLat(point).addTo(map.value);

  // 绑定删除事件
  const index = MPPoint!.features.length - 1;
  const delFunc = (event: Event) => {
    event.stopPropagation();
    MPTooltips[index]!.remove();
    MPTooltips.splice(index, 1, null);
    MPPoint!.clearIndexFeature(index);
    el?.removeEventListener('click', delFunc);
    el = null;
  };
  el.addEventListener('click', delFunc);
  MPTooltips.push(marker);
};

// 点位信息提交成功
const handleMPSuccess = (data: any) => {
  MPPointInfoDrawer.value = false;
  const index = MPPoint!.features.findIndex(
    (item: any) => item.properties.id === MPpointFeature.value.properties.id
  );
  if (index >= 0) {
    // 删除标记点
    MPTooltips[index]?._element.click();
    const layerId = data.layerId + '';
    // 更新点位图层
    if (!layerCollection[layerId]) {
      // 未创建图层则先行创建
      layerCollection[layerId] = new CreateImgMarkerLayer(
        layerId,
        { 'icon-opacity': 1 },
        '', // 不指定图层统一icon，由点位 Feature 数据自定义icon
        0.5
      );
      map.value.on('mouseenter', [layerId], () => {
        map.value.setCursor('pointer');
      });
      map.value.on('mouseleave', [layerId], () => {
        map.value.setCursor('');
      });
      // 点击打开点位详情弹窗
      map.value.on('click', layerId, (e: any) => {
        pointFeature.value = e.features[0];
        !pointInfoDrawer.value && (pointInfoDrawer.value = true);
        MPPointInfoDrawer.value = false; // 关闭点位标记，点位信息录入抽屉
      });
    }
    layerCollection[layerId].features.push({
      type: 'Feature',
      properties: {
        id: data.id,
        layerId,
        avg: 10,
        icon: layerId, // 由图层id注册的图片
        layerType: data.layerType,
        sourceData: data
      },
      geometry: {
        type: 'Point',
        coordinates: [data.longtitude, data.latitude]
      }
    });
    layerCollection[layerId]?.changeFeatures();
  }
};

/*  标注线段
------------------------------------------------ */
const MLTooltips = [] as Array<Array<Marker>>; // 历史标注线的tip集合 【【】】
let MLCurrentPoints = [] as Array<Position>; // 当前标注线段的点位集合【】
let MLPreCurrentPoints = [] as Array<Position>; // 当前标注线段的已选点位与预选点位集合【】
let MLCurrentTooltips = [] as Array<Marker>; // 当前标注线段的tip集合【】
let MLPoint: CreateCycleLayer;
let MLFixLine: CreateLineLayer;
let MLTooltip: Marker; // 拖拽线指示标签
const MLTooltipEl = document.createElement('div');
MLTooltipEl.setAttribute('class', 'measure-line-result');
/**
 * 功能入口
 */
const markerLine = () => {
  // 初始化数据、图层
  initMarkerLine();

  // 单击鼠标左键增加标注点
  map.value.on('click', markerLineLeftClick);

  // 滑动鼠标显示下一个预选标注点的连线距离 tip
  MLTooltip = new Marker({
    element: MLTooltipEl,
    anchor: 'left',
    offset: [8, 0]
  })
    .setLngLat([0, 0])
    .addTo(map.value);
  map.value.on('mousemove', markerMoveLine);

  // 单击鼠标右键关闭标注功能
  map.value.once('contextmenu', () => {
    // 取消事件关联
    map.value.off('click', markerLineLeftClick);
    map.value.off('mousemove', markerMoveLine);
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
 * 初始化数据、图层
 */
const initMarkerLine = () => {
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
const markerLineLeftClick = (e: MapMouseEvent) => {
  marker.value = '4'; // 消除选中状态
  MLCurrentTooltips = MLTooltips[MLTooltips.length - 1];
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  getMarkerLineRes(point);
  MLCurrentPoints.push(point);
  addPoint(point as Position);
};

/**
 * 获取线段长度标签
 */
const getMarkerLineRes = (coords: LngLatLike) => {
  const ele = document.createElement('div');
  ele.setAttribute('class', 'marker-line-result');
  const option: MarkerOptions = {
    element: ele,
    anchor: 'left',
    offset: [8, 0]
  };
  ele.innerHTML =
    MLCurrentPoints.length === 0 ? '起点' : getLength(MLCurrentPoints, coords);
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
const addPoint = (coords: Position) => {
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
const markerMoveLine = (e: MapMouseEvent) => {
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  if (MLCurrentPoints.length > 0) {
    const index = MLFixLine.features.length - 1;
    MLPreCurrentPoints = [...MLCurrentPoints, point];
    const newFixLinePoints = computeFixedLinePoints(MLPreCurrentPoints);
    MLTooltipEl.innerText = getLength(MLCurrentPoints, point);
    MLFixLine.changeIndexFeature(index, newFixLinePoints);
  } else {
    MLTooltipEl.innerText = '点击左键开始标注，右键结束标注';
  }
  MLTooltip.setLngLat(point);
};

/**
 * 标注结束，增加删除用的tip
 */
const addDeleteTip = () => {
  // 创建 tip
  let endPoint = MLCurrentPoints[MLCurrentPoints.length - 1] as LngLatLike;
  let el: HTMLDivElement | null = document.createElement('div');
  el.setAttribute('class', 'measure-line-close');
  el.innerText = '×';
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

/*  标注多边形
------------------------------------------------ */
let MApoints = [] as Position[]; // 本次标注采集点集合
let ppPosition = [] as Position[][];
let MAPointLayer: CreateCycleLayer; // 多边形标注点位图层
let MALineLayer: CreateLineLayer; // 多边形标注线段图层
let MAFillLayer: CreateFillLayer; // 多边形标注填充图层

// 左键采集本次标注所需点位
const markerPolygonLeftClick = (e: MapMouseEvent) => {
  marker.value = '4'; // 消除选中状态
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
      properties: {}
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

// 右键结束标注
const markerPolygonRightClick = () => {
  // 消除动态更新的点
  const index = MAFillLayer.features.length - 1;
  MAFillLayer.changeIndexFeature(index, ppPosition);
  MLTooltip.remove();
  getMARes();

  MApoints = [] as Position[]; // 本次标注采集点集合
  ppPosition = [] as Position[][]; // 本次标注采集点集合
  map.value.off('click', markerPolygonLeftClick);
  map.value.off('mousemove', markerMoveArea);
  map.value.setCursor('default');
};

// 鼠标拖动动态变更标注多边形面积
const markerMoveArea = (e: MapMouseEvent) => {
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  if (MApoints.length < 1) {
    MLTooltipEl.innerText = '点击左键开始标注，右键结束标注';
  } else if (MApoints.length < 3) {
    MLTooltipEl.innerText = '请继续点击选取坐标点';
  } else {
    const fillMovePoints = [[...MApoints, point, MApoints[0]]];
    const index = MAFillLayer.features.length - 1;
    MAFillLayer.changeIndexFeature(index, fillMovePoints);
    const area = getArea(MApoints, point);
    MLTooltipEl.innerText = `面积：${area} - 【右键结束标注】`;
  }
  MLTooltip.setLngLat(point);
};

// 结束标注，增加面积结果以及删除tip
const MAResTips: Array<Marker | null> = [];
const getMARes = () => {
  // 增加 tip
  let endPoint = MApoints[MApoints.length - 1] as LngLatLike;
  let el: HTMLDivElement | null = document.createElement('div');
  el.setAttribute('class', 'measure-area-close');
  el.innerText = getArea(MApoints) + ' ×';
  const option: MarkerOptions = {
    element: el,
    anchor: 'top',
    offset: [0, 10]
  };
  const marker = new Marker(option).setLngLat(endPoint).addTo(map.value);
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
    el?.removeEventListener('click', delFnc);
    el = null;
  };
  el.addEventListener('click', delFnc);
};

// 执行入口
const markerPolygon = () => {
  // 新建图层
  if (!MAPointLayer && !MALineLayer && !MAFillLayer) {
    MAPointLayer = new CreateCycleLayer('maPointLayer', {
      'circle-color': '#ffffff',
      'circle-radius': 4.5,
      'circle-stroke-width': 2,
      'circle-stroke-color': '#ff0000'
    });
    MALineLayer = new CreateLineLayer('maLineLayer', {
      'line-color': '#ff0000',
      'line-width': 2,
      'line-opacity': 0.65
    });
    MAFillLayer = new CreateFillLayer('maFillLayer', {
      'fill-color': '#ff0000',
      'fill-opacity': 0.15
    });
  }
  MLTooltip = new Marker({
    element: MLTooltipEl,
    anchor: 'left',
    offset: [8, 0]
  })
    .setLngLat([0, 0])
    .addTo(map.value);
  map.value.on('mousemove', markerMoveArea);
  map.value.on('click', markerPolygonLeftClick);
  map.value.once('contextmenu', markerPolygonRightClick);
};

// 选取标注工具
const handleClickTool = (index: '1' | '2' | '3' | '4') => {
  marker.value = index;
  selectMarker();
};
</script>
<script lang="ts">
export default {
  name: 'ToolMarker'
};
</script>

<template>
  <div class="marker">
    <el-tooltip
      effect="dark"
      :content="$t('map.markerPoint')"
      placement="top-start"
    >
      <div class="marker" @click="handleClickTool('3')">
        <svg class="icon svg-20" aria-hidden="true">
          <use href="#local-6l5af795"></use>
        </svg>
      </div>
    </el-tooltip>
    <el-tooltip
      effect="dark"
      :content="$t('map.markerLine')"
      placement="top-start"
    >
      <div class="marker" @click="handleClickTool('1')">
        <svg class="icon svg-20" aria-hidden="true">
          <use href="#xianduan"></use>
        </svg>
      </div>
    </el-tooltip>
    <el-tooltip
      effect="dark"
      :content="$t('map.markerPolygon')"
      placement="top-start"
    >
      <div class="marker" @click="handleClickTool('2')">
        <svg class="icon svg-20" aria-hidden="true">
          <use href="#huaduobianxing"></use>
        </svg>
      </div>
    </el-tooltip>
    <el-tooltip
      effect="dark"
      :content="$t('map.closeMarker')"
      placement="top-start"
    >
      <div class="marker mg-l-a" @click="emit('close')">
        <svg class="icon svg-20" aria-hidden="true">
          <use href="#close-one-gddcimmp"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 新增点位信息 -->
    <SvDrawer v-model="MPPointInfoDrawer" title="信息录入" :width="450">
      <create-point-layer-item
        :feature="MPpointFeature"
        @submit-success="handleMPSuccess"
      />
    </SvDrawer>
  </div>
</template>

<style scoped lang="scss">
.marker {
  @include flex(row, flex-start, center);

  .marker {
    @include box-size(30px, 30px);
    @include flex(row, center, center);
    margin: 0 8px;
    cursor: pointer;

    &:hover {
      background-color: #dedede;
    }
  }
}
</style>
