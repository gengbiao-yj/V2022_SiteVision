<!-- 组件：标注点位、线段、多边形 -->
<script setup lang="ts">
import {
  map,
  filterTreeRef,
  getNode,
  CreateLineLayer,
  CreateCycleLayer,
  CreateFillLayer,
  CreateImgMarkerLayer,
  MPLayerInfoDrawer,
  layerInfoDrawer,
  ReportLayerInfoDrawer,
  MapFlyTo
} from '@/views/Map/utils';
import {
  getLength,
  getArea,
  calculateCenter,
  createGeoJSONCircle,
  CoordinateTransform
} from '@/utils';
import { MapMouseEvent, MarkerOptions, LngLatLike, Marker } from 'mapbox-gl';
import { Position } from 'geojson';
import { basicStore } from '@/pinia';
import { getLegendList, saveAssociationPointInfo } from '@/apis/user';
import SvDrawer from '@comps/PublicGlobal/SvDrawer.vue';
import CreateLayerFeaturesItem from '@/views/Map/components/CreateLayerFeaturesItem.vue';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import { ElLoading, ElMessage } from 'element-plus';
import { getLengthM } from '@/utils/map';
import { mapBoxIsochrone } from '@/apis/amap';

const userInfo = basicStore.getUserInfo();
const marker = ref<10 | 20 | 30 | 4>(4); // 标注工具类别：1- 标注线段 2- 标注多边形 4- 标注点位 4- 初始状态
const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL?.split('.cn/') as string[];
const fileUrl = `${baseURLArr[0]}.cn/`;
const layerId = ref<number>(0); // 选中标记的图层id
const MarkerFeature = ref<any>({}); // 标注图层点击后获取的fea信息

/**
 * 选择标注工具
 */
const selectMarker = () => {
  map.value.setCursor('crosshair');
  if (marker.value === 20) {
    markerLine();
  } else if (marker.value === 30) {
    markerPolygon();
  } else if (marker.value === 10) {
    markerPoint();
  }
};

/*  标注点位开始
------------------------------------------------ */
const MPTooltips = [] as Array<Marker | null>; // 历史标注点的tip集合 【【】】
let MPTooltip: Marker; // 指示标签
let MPPoint: CreateImgMarkerLayer;
const MPTooltipEl = document.createElement('div');
MPTooltipEl.setAttribute('class', 'measure-line-result');
/**
 * 功能入口
 */
const markerPoint = () => {
  // 初始化数据、图层
  if (!MPPoint) {
    MPPoint = new CreateImgMarkerLayer(
      'MPPointLayer',
      { 'icon-opacity': 1 },
      '', //require('@/assets/img/map/markerPoint.png'),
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
      e.preventDefault(); // 阻止事件继续传播
      e.features[0].properties.centerPoint = JSON.parse(
        e.features[0].properties.centerPoint
      );
      e.features[0].properties.apiList = JSON.parse(
        JSON.stringify(layerConfig.apiList || [])
      );
      MarkerFeature.value = e.features[0];
      !MPLayerInfoDrawer.value && (MPLayerInfoDrawer.value = true);
      layerInfoDrawer.value = false; // 关闭点位详情弹窗
      ReportLayerInfoDrawer.value = false; // 关闭区域报告，点位信息录入抽屉
    });
    // 创建排他指示图层（同心圆用于显示排他保护范围）
    if (layerConfig.isExclusive !== 0) {
      map.value.addSource('MPPointLayer_exclusive_source', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: []
        }
      });
      map.value.addLayer(
        {
          id: 'MPPointLayer_exclusive',
          type: 'fill',
          source: 'MPPointLayer_exclusive_source',
          paint: {
            'fill-color': ['get', 'fillColor'], // 'rgba(253,53,27,0.35)',
            'fill-outline-color': '#494242'
          }
        },
        'backgroundLayer'
      );
    }
  }

  // 更新点位图层
  if (filterTreeRef.value && layerId.value) {
    const keys = filterTreeRef.value!.getCheckedKeys();
    const treeNode = getNode(layerId.value + '', filterTreeRef.value?.data);
    if (!keys.includes(treeNode.id)) {
      filterTreeRef.value!.setChecked(treeNode.id, false, true);
      const ti = setTimeout(() => {
        filterTreeRef.value!.setChecked(treeNode.id, true, true);
        clearTimeout(ti);
      }, 50);
    }
  }

  // 单击鼠标左键增加标注点
  map.value.once('click', handleMarkerPointClick);

  // 单击鼠标右键关闭标注功能
  map.value.once('contextmenu', markerPointRightClick);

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

const markerPointRightClick = () => {
  // 取消事件关联
  map.value.off('click', handleMarkerPointClick);
  map.value.off('mousemove', markerMovePointerTip);
  const _source = map.value.getSource('MPPointLayer_exclusive_source');
  _source &&
    _source.setData({
      type: 'FeatureCollection',
      features: []
    });
  // 恢复鼠标样式
  map.value.setCursor('default');
  // 移除拖拽线相关
  MPTooltip && MPTooltip.remove();
  marker.value = 4;
};

// 鼠标移动更新点位标注提示标签
const markerMovePointerTip = (e: MapMouseEvent) => {
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  MPTooltipEl.innerText = '点击左键标注，右键结束标注';
  MPTooltip.setLngLat(point);
  if (layerConfig.isExclusive !== 0) {
    const ret = createGeoJSONCircle(
      [e.lngLat.lng, e.lngLat.lat],
      layerConfig.exclusiveRange / 1000,
      64
    );
    const features = [
      {
        id: Date.now(),
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [ret]
        },
        properties: {
          fillColor:
            layerConfig.isExclusive === 2
              ? 'rgba(253,53,27,0.35)'
              : 'rgba(250,150,2,0.35)'
        }
      }
    ];
    const _source = map.value.getSource('MPPointLayer_exclusive_source');
    _source &&
      _source.setData({
        type: 'FeatureCollection',
        features: features
      });
  }
};

// 点位图层排他判断
const handlePointExclusive = (e: MapMouseEvent) => {
  const isExclusive = layerConfig.isExclusive;
  const exclusiveRange = layerConfig.exclusiveRange;
  // 获取某个图层当前可视范围内的所有点位
  if (isExclusive === 1 || isExclusive === 2) {
    // 1. 查询圆形范围内的点要素
    const features = map.value.querySourceFeatures(`sv-layerSource${groupId}`, {
      sourceLayer: `${layerId.value}` // 指定查询的图层ID
    });
    const distances = features.map((item: any) => {
      const start = [e.lngLat.lng, e.lngLat.lat];
      const end = item.geometry.coordinates;
      return getLengthM([start, end]);
    });
    if (distances.some(e => e < exclusiveRange)) {
      return isExclusive;
    } else {
      return 0;
    }
  }
};

// 鼠标点击地图创建点位标注
const handleMarkerPointClick = (e: MapMouseEvent) => {
  const res = handlePointExclusive(e);
  if (res === 2) {
    ElMessage.warning(
      `周围${layerConfig.exclusiveRange}米范围内已存在排他点位`
    );
    map.value.once('click', handleMarkerPointClick);
  } else if (res === 1) {
    ElMessageBox.confirm(
      `周围${layerConfig.exclusiveRange}米范围内已存在排他点位，是否继续？`,
      '警告',
      {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
      .then(() => {
        markerPointClick(e, layerId.value);
      })
      .catch(() => {
        ElMessage({
          type: 'info',
          message: '已取消'
        });
        map.value.once('click', handleMarkerPointClick);
      });
  } else {
    markerPointClick(e, layerId.value);
  }
};

// 判断以及创建关联面图层（等时圈、缓冲区）
const addAssociationLayerFeature = (
  e: MapMouseEvent,
  layerId: any,
  positions: Position[],
  associatedLayerFeatureId: any,
  associatedTypeName: string,
  associatedLayerConfig: any
) => {
  MApoints = positions;
  ppPosition = [[...MApoints, MApoints[0]]];
  MAPointLayer.features.push({
    type: 'Feature',
    geometry: {
      type: 'MultiPoint',
      coordinates: [] // // 因过于密集，不展示连线点 coordinates: MApoints
    },
    properties: {}
  });
  MALineLayer.features.push({
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: ppPosition
    },
    properties: {
      lineColor: associatedLayerConfig.borderColor,
      lineWidth: associatedLayerConfig.borderThickness,
      lineDasharray: [5, associatedLayerConfig.borderLine === 'line' ? 0 : 5]
    }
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
      layerId: layerId,
      associatedLayerFeatureId, // 面关联的点位图层id
      associatedTypeName, // 关联面的类型名称：缓冲区、等时圈（步行、骑行、驾驶）
      fillColor: associatedLayerConfig.fillColor
    }
  });
  MAPointLayer.changeFeatures();
  MALineLayer.changeFeatures();
  MAFillLayer.changeFeatures();
  // 消除动态更新的点
  const index = MAFillLayer.features.length - 1;
  if (index >= 0) {
    MAFillLayer.changeIndexFeature(index, ppPosition);
    getMARes();
  }
  MApoints = [] as Position[]; // 本次标注采集点集合
  ppPosition = [] as Position[][]; // 本次标注采集点集合
};
const handleCreateAssociationLayer = (e: MapMouseEvent, id) => {
  const associationList = layerConfig.associationList;
  const isAssociation = layerConfig.isAssociation;
  const layerList = groupLayerList.value
    .map((item: any) => item.layerList || [])
    .flat();
  if (isAssociation === 1) {
    // 填充图层数据
    associationList.forEach(async (a: any) => {
      // 创建图层
      const associationLayer = layerList.find(
        (item: any) => item.id === a.layerId
      );
      // 新建图层
      if (!MAPointLayer && !MALineLayer && !MAFillLayer) {
        MAPointLayer = new CreateCycleLayer('maPointLayer', {
          'circle-color': '#ffffff',
          'circle-radius': 4.5,
          'circle-stroke-width': associationLayer.borderThickness || 2,
          'circle-stroke-color': associationLayer.borderColor || '#ff0000'
        });
        MALineLayer = new CreateLineLayer('maLineLayer', {
          'line-color': ['get', 'lineColor'], // associationLayer.borderColor || '#ff0000',
          'line-width': ['get', 'lineWidth'], // associationLayer.borderThickness || 1,
          'line-dasharray': ['get', 'lineDasharray'] // [5, associationLayer.borderLine === 'line' ? 0 : 5]
        });
        MAFillLayer = new CreateFillLayer(
          'maFillLayer',
          {
            'fill-color': ['get', 'fillColor'] // associationLayer.fillColor || '#ff0000'
          },
          'backgroundLayer'
        );
      }

      if (a.isSelected === 1 && a.time) {
        if (a.code === 'bufferArea') {
          const ret = createGeoJSONCircle(
            [e.lngLat.lng, e.lngLat.lat],
            a.time / 1000,
            32
          );
          addAssociationLayerFeature(
            e,
            a.layerId,
            ret,
            id,
            a.name,
            associationLayer
          );
        } else {
          const loading = ElLoading.service({
            lock: true,
            text: 'Loading',
            background: 'rgba(225,225,225,0.41)'
          });
          // 坐标转换，将点击地图获取的 GCJ-02 坐标转为 WGS-84
          const { lat, lon } = CoordinateTransform.gcj_decrypt(
            e.lngLat.lat,
            e.lngLat.lng
          );
          const { features } = await mapBoxIsochrone(
            a.code,
            lon,
            lat,
            a.time
          ).finally(() => {
            loading.close();
          });
          if (Array.isArray(features) && features.length > 0) {
            features[0].geometry.coordinates[0].forEach((j: any) => {
              const { lat, lon } = CoordinateTransform.gcj_encrypt(j[1], j[0]);
              j[0] = lon;
              j[1] = lat;
            });
            addAssociationLayerFeature(
              e,
              a.layerId,
              features[0].geometry.coordinates[0],
              id,
              a.name,
              associationLayer
            );
          }
        }
      }
    });
  }
};

const markerPointClick = (e: MapMouseEvent, currentLayerId: number) => {
  // 判断缩放级别是否在设置范围内，不在则自动缩放地图
  const res = checkZoomLevel([e.lngLat.lng, e.lngLat.lat]);
  if (!res) {
    ElMessage({
      type: 'warning',
      message: `标注该图层的缩放级别在${layerConfig.zoomLevelMin}-${layerConfig.zoomLevelMax}之间，请重新点击地图！`,
      duration: 6000
    });
    map.value.once('click', handleMarkerPointClick);
    return;
  }

  MPTooltips.forEach((e: any) => {
    e?._element.click();
  });
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  const _id = Date.now();
  const fes = {
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: point
    },
    properties: {
      id: _id,
      avg: 10,
      layerType: 10,
      icon: layerId.value,
      layerId: currentLayerId,
      centerPoint: point
    }
  };
  MPPoint?.features.push(fes);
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
    MPLayerInfoDrawer.value && (MPLayerInfoDrawer.value = false);
  };
  el.addEventListener('click', delFunc);
  MPTooltips.push(marker);

  // 取消事件关联
  map.value.off('click', handleMarkerPointClick);
  map.value.off('mousemove', markerMovePointerTip);
  // 恢复鼠标样式
  map.value.setCursor('default');
  // 移除拖拽线相关
  MPTooltip.remove();
  const _source = map.value.getSource('MPPointLayer_exclusive_source');
  _source &&
    _source.setData({
      type: 'FeatureCollection',
      features: []
    });
  layerId.value = 0;

  // 默认打开标注编辑弹窗
  fes.properties.apiList = JSON.parse(
    JSON.stringify(layerConfig.apiList || [])
  );
  MarkerFeature.value = fes;
  !MPLayerInfoDrawer.value && (MPLayerInfoDrawer.value = true);
  layerInfoDrawer.value = false; // 关闭点位详情弹窗
  ReportLayerInfoDrawer.value = false; // 关闭区域报告，点位信息录入抽屉
  handleCreateAssociationLayer(e, _id);
};

// 点位信息提交成功
const handleMPSuccess = (data: any) => {
  MPLayerInfoDrawer.value = false;
  const index = MPPoint!.features.findIndex(
    (item: any) => item.properties.id === MarkerFeature.value.properties.id
  );
  if (index >= 0) {
    // 删除标记点
    MPTooltips[index]?._element.click();
    const layerId = data.layerId + '';
    // 更新点位图层
    const treeNode = getNode(layerId, filterTreeRef.value?.data);
    filterTreeRef.value!.setChecked(treeNode.id, false, true);
    const ti = setTimeout(() => {
      filterTreeRef.value!.setChecked(treeNode.id, true, true);
      clearTimeout(ti);
    }, 50);

    // 处理关联图层
    if (layerConfig.isAssociation === 1) {
      const features = MAFillLayer.features.filter(
        (item: any) =>
          item.properties.associatedLayerFeatureId ===
          MarkerFeature.value.properties.id
      );
      if (features.length > 0) {
        const _data = features.map((item: any) => {
          return {
            Latitude: data.Latitude,
            Longitude: data.Longitude,
            Creator: data.Creator,
            CreateUserId: userInfo.userId,
            Location: JSON.stringify(item.geometry.coordinates),
            associationId: data.ID,
            layerId: item.properties.layerId,
            Address: data.Address,
            Name: item.properties.associatedTypeName
          };
        });
        saveAssociationPointInfo(_data).then(res => {
          const { code } = res;
          if (code === 200) {
            features.forEach((a: any) => {
              const index = MAFillLayer!.features.findIndex(
                (item: any) => item.properties.id === a.properties.id
              );
              if (index >= 0) {
                // 删除标记点
                MAResTips[index]?._element.click();
              }
            });
            // 更新点位图层
            const _treeNodeId: number[] = [];
            features.forEach((c: any) => {
              const _treeNode = getNode(
                c.properties.layerId + '',
                filterTreeRef.value?.data
              );
              _treeNodeId.push(_treeNode.id);
            });
            const checked = filterTreeRef.value!.getCheckedKeys();
            _treeNodeId.push(...checked);
            filterTreeRef.value!.setCheckedKeys([]);
            const ti = setTimeout(() => {
              filterTreeRef.value!.setCheckedKeys(_treeNodeId);
              clearTimeout(ti);
            }, 80);
          }
        });
      }
    }
  }
};
/*  标注点位结束
------------------------------------------------ */

/*  标注线段开始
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
  map.value.once('contextmenu', markerLineRightClick);
};

const markerLineRightClick = () => {
  if (MLCurrentPoints.length < 2) {
    // 单击鼠标右键关闭标注功能
    map.value.once('contextmenu', markerLineRightClick);
    return;
  }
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
  layerId.value = 0;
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
  // 判断缩放级别是否在设置范围内，不在则自动缩放地图
  const res = checkZoomLevel([e.lngLat.lng, e.lngLat.lat]);
  if (!res) {
    ElMessage({
      type: 'warning',
      message: `标注该图层的缩放级别在${layerConfig.zoomLevelMin}-${layerConfig.zoomLevelMax}之间，请重新点击地图！`,
      duration: 6000
    });
    return;
  }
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
    MPLayerInfoDrawer.value && (MPLayerInfoDrawer.value = false);
  };
  el.addEventListener('click', delFunc);
  MLCurrentTooltips.push(marker);
};
/*  标注线段结束
------------------------------------------------ */

/*  标注多边形开始
------------------------------------------------ */
let MApoints = [] as Position[]; // 本次标注采集点集合
let ppPosition = [] as Position[][];
let MAPointLayer: CreateCycleLayer; // 多边形标注点位图层
let MALineLayer: CreateLineLayer; // 多边形标注线段图层
let MAFillLayer: CreateFillLayer; // 多边形标注填充图层

// 左键采集本次标注所需点位
const markerPolygonLeftClick = (e: MapMouseEvent) => {
  // 判断缩放级别是否在设置范围内，不在则自动缩放地图
  const res = checkZoomLevel([e.lngLat.lng, e.lngLat.lat]);
  if (!res) {
    ElMessage({
      type: 'warning',
      message: `标注该图层的缩放级别在${layerConfig.zoomLevelMin}-${layerConfig.zoomLevelMax}之间，请重新点击地图！`,
      duration: 6000
    });
    return;
  }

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
      properties: {
        lineColor: layerConfig.borderColor || '#ff0000',
        lineWidth: layerConfig.borderThickness || 1,
        lineDasharray: [5, layerConfig.borderLine === 'line' ? 0 : 5]
      }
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
        layerId: layerId.value,
        fillColor: layerConfig.fillColor || '#ff0000'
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

// 右键结束标注
const markerPolygonRightClick = () => {
  if (MApoints.length < 3) {
    map.value.once('contextmenu', markerPolygonRightClick);
    return;
  }
  // 消除动态更新的点
  const index = MAFillLayer.features.length - 1;
  if (index >= 0) {
    MAFillLayer.changeIndexFeature(index, ppPosition);
    getMARes();
  }
  MLTooltip.remove();
  MApoints = [] as Position[]; // 本次标注采集点集合
  ppPosition = [] as Position[][]; // 本次标注采集点集合
  map.value.off('click', markerPolygonLeftClick);
  map.value.off('mousemove', markerMoveArea);
  map.value.setCursor('default');
  isMarkerFillLayer = false;
  marker.value = 4;
  layerId.value = 0;

  // 直接打开信息录入弹窗
  const centerPoint = calculateCenter(
    MAFillLayer.features[index].geometry.coordinates[0]
  ) as any;
  MAFillLayer.features[index].properties.apiList = JSON.parse(
    JSON.stringify(layerConfig.apiList || [])
  );
  MarkerFeature.value = MAFillLayer.features[index];
  MarkerFeature.value.properties.centerPoint = centerPoint;
  !MPLayerInfoDrawer.value && (MPLayerInfoDrawer.value = true);
  layerInfoDrawer.value = false; // 关闭图层详情弹窗
  ReportLayerInfoDrawer.value = false; // 关闭区域报告，点位信息录入抽屉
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
  if (MApoints.length < 3) return;
  // 增加 tip
  let endPoint = MApoints[MApoints.length - 1] as LngLatLike;
  let el: HTMLDivElement | null = document.createElement('div');
  el.setAttribute('class', 'measure-area-close');
  el.innerText = getArea(MApoints) + ' X';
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
    MPLayerInfoDrawer.value && (MPLayerInfoDrawer.value = false);
  };
  el.addEventListener('click', delFnc);
};

// 执行入口
let isMarkerFillLayer = false;
const markerPolygon = () => {
  isMarkerFillLayer = true;
  // 新建图层
  if (!MAPointLayer && !MALineLayer && !MAFillLayer) {
    MAPointLayer = new CreateCycleLayer('maPointLayer', {
      'circle-color': '#ffffff',
      'circle-radius': 4.5,
      'circle-stroke-width': layerConfig.borderThickness || 2,
      'circle-stroke-color': layerConfig.borderColor || '#ff0000'
    });
    MALineLayer = new CreateLineLayer('maLineLayer', {
      'line-color': ['get', 'lineColor'],
      'line-width': ['get', 'lineWidth'],
      'line-dasharray': ['get', 'lineDasharray']
      // 'line-color': layerConfig.borderColor || '#ff0000',
      // 'line-width': layerConfig.borderThickness || 1,
      // 'line-dasharray': [5, layerConfig.borderLine === 'line' ? 0 : 5]
    });
    MAFillLayer = new CreateFillLayer(
      'maFillLayer',
      {
        'fill-color': ['get', 'fillColor']
        // 'fill-color': layerConfig.fillColor || '#ff0000'
      },
      'backgroundLayer'
    );
    // 点击打开标记，信息录入弹窗
    map.value.on('mouseenter', ['maFillLayer'], () => {
      map.value.setCursor('pointer');
    });
    map.value.on('mouseleave', ['maFillLayer'], () => {
      map.value.setCursor('');
    });
    map.value.on('click', 'maFillLayer', (e: any) => {
      if (e.defaultPrevented) return;
      if (!isMarkerFillLayer) {
        const centerPoint = calculateCenter(
          e.features[0].geometry.coordinates[0]
        ) as any;
        e.features[0].properties.apiList = JSON.parse(
          JSON.stringify(layerConfig.apiList || [])
        );
        MarkerFeature.value = e.features[0];
        MarkerFeature.value.properties.centerPoint = centerPoint;
        !MPLayerInfoDrawer.value && (MPLayerInfoDrawer.value = true);
        layerInfoDrawer.value = false; // 关闭图层详情弹窗
        ReportLayerInfoDrawer.value = false; // 关闭区域报告，点位信息录入抽屉
      }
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

// 多边形信息提交成功
const handleMASuccess = (data: any) => {
  MPLayerInfoDrawer.value = false;
  const index = MAFillLayer!.features.findIndex(
    (item: any) => item.properties.id === MarkerFeature.value.properties.id
  );
  if (index >= 0) {
    // 删除标记点
    MAResTips[index]?._element.click();
    const layerId = data.layerId + '';
    // 更新点位图层
    const treeNode = getNode(layerId, filterTreeRef.value?.data);
    filterTreeRef.value!.setChecked(treeNode.id, false, true);
    const ti = setTimeout(() => {
      filterTreeRef.value!.setChecked(treeNode.id, true, true);
      clearTimeout(ti);
    }, 50);
  }
};
/*  标注多边形结束
------------------------------------------------ */

/*  选取标注工具
------------------------------------------------ */
const handleClickTool = (index: 10 | 20 | 30 | 4) => {
  handleGetLegendList(index);
};
onMounted(() => {
  handleClickTool(10);
});

let layerConfig = {
  borderThickness: 1,
  borderColor: '#ff0000',
  fillColor: '#ff000033',
  zoomLevelMin: 3,
  zoomLevelMax: 18,
  isExclusive: 0, // 0-不判断排他 1-弱排他 2-强排他
  exclusiveRange: 0, // 排他判断范围
  associationList: [], // 关联商圈配置列表
  isAssociation: 0
};
let groupId = 0;
const handleMarkerLayer = (id: number, config: any, _groupId: number) => {
  if (marker.value === 10) {
    // 取消事件关联
    map.value.off('click', handleMarkerPointClick);
    map.value.off('mousemove', markerMovePointerTip);
    // 恢复鼠标样式
    map.value.setCursor('default');
    // 移除拖拽线相关
    MPTooltip && MPTooltip.remove();
  }
  if (marker.value === 30) {
    MLTooltip && MLTooltip.remove();
    MApoints = [] as Position[]; // 本次标注采集点集合
    ppPosition = [] as Position[][]; // 本次标注采集点集合
    map.value.off('click', markerPolygonLeftClick);
    map.value.off('mousemove', markerMoveArea);
    map.value.setCursor('default');
  }
  nextTick(() => {
    layerId.value = id;
    layerConfig = config;
    groupId = _groupId;
    marker.value = config.layerType;
    selectMarker();
  });
};

/*  获取群组图层列表
------------------------------------------------ */
const groupLayerList = ref<any>([]); // 群组图层信息树

// 获取图层信息
const handleGetLegendList = () => {
  getLegendList({
    cusNo: userInfo.cusNo || '',
    userId: userInfo.userId
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      groupLayerList.value = data
        .filter(
          (d: any) =>
            Array.isArray(d.layerList) && d.layerList.length > 0 && !!d.cusNo // 群组图层包含图层列表且cusNo有值（非公共图层）
        )
        .map((e: any) => {
          e.layerList = e.layerList.filter((f: any) => f.isSystemData === 0); // 点位图层且是非系统数据的图层（自定义标注）
          return e;
        });
    }
  });
};

// 图层信息提交成功
const handleMarkerSuccess = (data: any) => {
  data.layerType === 10 && handleMPSuccess(data);
  data.layerType === 30 && handleMASuccess(data);
};

// 开始标记时，检查地图缩放是否符合图层设置的规则，不符合则缩放地图
const checkZoomLevel = (point: any) => {
  const zoomLevelMin = layerConfig.zoomLevelMin || 3;
  const zoomLevelMax = layerConfig.zoomLevelMax || 18;
  const zoom = map.value.getZoom();
  if (zoom < zoomLevelMin || zoom > zoomLevelMax) {
    MapFlyTo(zoomLevelMin, point);
    return false;
  } else {
    return true;
  }
};
</script>
<script lang="ts">
export default {
  name: 'ToolMarker'
};
</script>

<template>
  <div>
    <div class="marker-layer-list">
      <div v-if="groupLayerList.length > 0" class="layer-select-container">
        <div
          v-for="(e, i) in groupLayerList.filter(
            j => Array.isArray(j.layerList) && j.layerList.length
          )"
          :key="i"
        >
          <h5>{{ e.groupName }}</h5>
          <div>
            <div
              v-for="(f, j) in e.layerList"
              :key="j"
              :class="{ 'layer-selected': f.id === layerId }"
              @click.stop="handleMarkerLayer(f.id, f, e.id)"
            >
              <!-- 点位图层图标 -->
              <el-image
                v-if="f.layerType === 10"
                :src="fileUrl + f.icon"
                style="width: 32px"
                fit="contain"
              />
              <!-- 多边形图层，填充示意 -->
              <div
                v-else-if="f.layerType === 30"
                class="fill-layer"
                :style="{
                  border: `${f.borderLine === 'line' ? 'solid' : 'dashed'} ${
                    f.borderThickness
                  }px ${f.borderColor}`,
                  backgroundColor: f.fillColor
                }"
              ></div>
              <!-- 图层名称 -->
              <el-tooltip
                effect="dark"
                :content="f.layerName"
                placement="top-start"
              >
                <div class="layer-name">{{ f.layerName }}</div>
              </el-tooltip>
              <!-- 图层类型 icon -->
              <svg
                v-if="f.layerType === 10 && false"
                class="icon svg-20"
                aria-hidden="true"
              >
                <use href="#local-6l5af795"></use>
              </svg>
              <svg
                v-if="f.layerType === 20 && false"
                class="icon svg-20"
                aria-hidden="true"
              >
                <use href="#xianduan"></use>
              </svg>
              <svg
                v-if="f.layerType === 30 && false"
                class="icon svg-20"
                aria-hidden="true"
              >
                <use href="#huaduobianxing"></use>
              </svg>
            </div>
          </div>
        </div>
      </div>
      <el-empty
        v-if="groupLayerList.length <= 0"
        image-size="70"
        description="请先通过【数据管理】-【图层管理】添加图层群组并编辑图层信息"
      />
    </div>
    <!-- 新增点位信息 -->
    <SvDrawer v-model="MPLayerInfoDrawer" title="信息录入" :width="450">
      <CreateLayerFeaturesItem
        :feature="MarkerFeature"
        :layer-id="layerId"
        @submit-success="handleMarkerSuccess"
      />
    </SvDrawer>
  </div>
</template>

<style scoped lang="scss">
.marker-layer-list {
  width: 100%;
  height: 400px;
  overflow-y: auto;
}

.layer-select-container {
  > div {
    border-radius: 10px;
    padding: 10px 0;

    > h5 {
      border-left: 3px solid #0066ff;
      padding-left: 6px;
      height: 16px;
      line-height: 16px;
    }

    > div {
      @include flex(row, flex-start, flex-start);
      flex-wrap: wrap;
      > div {
        width: 48px;
        height: 65px;
        margin: 5px;
        //box-shadow: 0 0 5px rgba(0, 0, 0, 0.25);
        cursor: pointer;
        position: relative;
        border-radius: 5px;
        @include flex(column, center, center);

        &:hover {
          border: 1px dashed var(--el-color-primary);
        }

        &.layer-selected {
          background-color: #f1f1f1;
        }

        .layer-name {
          font-size: 12px;
          font-weight: 600;
          color: #333;
          width: 48px;
          text-align: center;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        > .fill-layer {
          width: 32px;
          height: 32px;
          border-radius: 50%;
        }

        > svg {
          margin-left: auto;
        }
      }
    }
  }
}
</style>
