<!-- 图层筛选 -->
<script setup lang="ts">
import {
  getLegendList,
  recordUserLayers,
  getVisualAttributesInfo,
  addLayersAttribute
} from '@/apis/user';
import {
  createMapImage,
  map,
  filterTreeRef,
  getNode,
  mapLoadHandleFnc,
  layerVectorCollection,
  layerInfoDrawer,
  MPLayerInfoDrawer,
  layerInfoFeature,
  ReportLayerInfoDrawer
} from '@/views/Map/utils';
import { basicStore } from '@/pinia';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import { calculateCenter } from '@/utils';
import { createPopupPolygonList } from '@/views/Map/components/HandleChoosePolygon/PopupPolygonList';
import { App } from 'vue';
import mapboxgl, { Popup } from 'mapbox-gl';
import { handleFindPointLayerItem } from '@/views/Map/ExternalCommunicationProcessing';

type NodeType = {
  id: number;
  label: string;
  level: number;
  type?: number;
  brandCode: string;
  treeNodeIcon: string;
  mapLoadImgUrl?: string;
  mapLoadImgId?: string;
  sourceId: string;
  layerId: string;
  groupId: string;
  children?: NodeType[];
};
const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL.split('.cn/');
const fileUrl = `${baseURLArr[0]}.cn/`;

const userInfo = basicStore.getUserInfo();
const treeData = reactive<NodeType[]>([]);
const defaultExpandedKeys = reactive<number[]>([]); // 默认展开的节点
const checkedNodes = reactive<NodeType[]>([]); // 当前选中的节点
const treeLoading = ref(false); // 数据查询中执行加载动画，避免操作时序问题
const defaultCheckedKeys = reactive<number[]>([]); // 图例筛选 tree 默认选中的节点
const { PopupPolygonList } = createPopupPolygonList();
const popupPolygonListApp = ref<App | null>(null);
let mapboxPopup: Popup;

// 递归获取树形节点上被禁用的sourceId
const getDisabled = (arr: any) => {
  return arr.reduce((acc: any, cur: any) => {
    if (cur.disabled) {
      acc.push(cur.sourceId);
    }
    if (Array.isArray(cur.children) && cur.children.length > 0) {
      acc.push(...getDisabled(cur.children));
    }
    return acc;
  }, []);
};

// 获取图例筛选列表
const handleGetLegendList = () => {
  getLegendList({
    cusNo: userInfo.cusNo || '',
    userId: userInfo.userId
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      // 生成筛选树
      defaultExpandedKeys.length = 0;
      defaultCheckedKeys.length = 0;
      data.forEach((t1: any, i1: number) => {
        // 群组
        const root: any = {
          id: t1.id,
          label: t1.groupName,
          level: 1,
          disabled: false,
          children: []
        };
        // 图层
        if (Array.isArray(t1.layerList) && t1.layerList.length > 0) {
          t1.layerList.forEach((t2: any) => {
            const item = {
              id: `${t1.id}${t2.id}`, // 筛选数的id，图层id不会重复，这里是防止图层id和群组id重复
              type: t2.layerType, // 图层类型 10-点 20-线 30-面
              label: t2.layerName, // 树形节点名称
              level: 2,
              treeNodeIcon: fileUrl + t2.icon, // 树形节点图标加载路径
              mapLoadImgUrl: fileUrl + t2.icon, // 地图加载图标资源地址
              mapLoadImgId: t2.id, // mapbox 图标Id（用图层id）
              sourceId: t2.id, // mapbox 图层的数据源Id，用于删除、加载（用图层id）
              layerId: t2.id, // mapbox 图层的Id，用于删除、加载（用图层id）
              disabled: t2.isDisable === 1,
              borderColor: t2.borderColor, // 填充图层30 - 边框颜色
              borderLine: t2.borderLine, // 填充图层30 - 边框线型
              borderThickness: t2.borderThickness, // 填充图层30 - 边框粗细
              fillColor: t2.fillColor, // 填充图层30 - 填充颜色
              iconDisplayScale: t2.iconDisplayScale, // 点位图层10 - 图标缩放比例
              groupId: t1.id, // 群组id
              zoomLevelMin: t2.zoomLevelMin, // 显示图层范围最小缩放级别
              zoomLevelMax: t2.zoomLevelMax, // 显示图层范围最大缩放级别
              isReport: t2.isReport, // 是否是报表图层
              intensity: t2.intensity || '', // 热力图 - 密度值
              weight: t2.weight || '',
              color: t2.color || '',
              heatmapCircleColor: t2.heatmapCircleColor || '',
              heatmapCircleRadius: t2.heatmapCircleRadius || '',
              heatmapCircleMinzoom: t2.heatmapCircleMinzoom || 14,
              radius: t2.radius || '',
              opacity: t2.opacity || '',
              isConfigAttribute: t2.isConfigAttribute || 0, // 是否启用信息编辑弹窗
              apiList: t2.apiList // 对外接口配置
            };
            root.children.push(item);
            if (t2.isChoose === 1) {
              defaultCheckedKeys.push(item.id);
              defaultExpandedKeys.indexOf(t1.id) < 0 &&
                defaultExpandedKeys.push(t1.id);
            }
            // 地图提前加载图标
            t2.layerType === 10 &&
              createMapImage(`${item.mapLoadImgId}`, item.mapLoadImgUrl);
          });
        }
        treeData.push(root); // 门店选项插入树形目录
      });

      const watcher = watch(
        () => filterTreeRef.value,
        val => {
          if (val) {
            nextTick(() => {
              filterTreeRef.value!.setCheckedKeys(defaultCheckedKeys);
              handleFindPointLayerItem();
              nextTick(handleNodeCheck);
              watcher();
            });
          }
        },
        {
          immediate: true
        }
      );
    }
  });
};
mapLoadHandleFnc.push(handleGetLegendList);

// 删除图层
const handleDeleteLayer = (layerId: string) => {
  if (layerVectorCollection[layerId]) {
    if (map.value.getLayer(layerId)) {
      map.value.removeLayer(layerId);
    }
    if (map.value.getLayer(layerId + 'line')) {
      map.value.removeLayer(layerId + 'line');
    }
    delete layerVectorCollection[layerId];
  }
};

// 处理 tree 选中与删除
const handleNodeCheck = (needRecord = true) => {
  treeLoading.value = true;
  const disabledArr = getDisabled(treeData);
  const selected = filterTreeRef
    .value!.getCheckedNodes()
    .filter(e => (e as NodeType).level !== 1) as NodeType[];

  // 后台记录当前选中、禁用的图层id
  needRecord &&
    recordUserLayers({
      layerIds: selected.map(e => e.sourceId).join(','),
      disableLayerId: disabledArr.join(','),
      userId: userInfo.userId
    });

  // 如果 没有任何选中的图层，则清除所有图层数据
  if (selected.length === 0) {
    Object.keys(layerVectorCollection).forEach(key => {
      handleDeleteLayer(key + '');
    });
    treeLoading.value = false;
    checkedNodes.length = 0;
    return;
  }

  // 找出数组a相对于数组b新增的数据
  const addArr = selected.filter(
    (x: NodeType) => !checkedNodes.some((y: NodeType) => x.id === y.id)
  );
  // 找出数组a相对于数组b减少的数据
  const delArr = checkedNodes.filter(
    (x: NodeType) => !selected.some((y: NodeType) => x.id === y.id)
  );
  checkedNodes.length = 0;
  checkedNodes.push(...selected);

  // 相较于上一次操作有取消勾选图层，则删除图层数据
  delArr.forEach((e: NodeType) => {
    const { layerId } = e;
    handleDeleteLayer(layerId + '');
  });

  if (Array.isArray(addArr) && addArr.length > 0) {
    // 依据群组id归类，合并请求数据
    const addArr2D = addArr.reduce((acc: any, cur: any) => {
      const type = cur.groupId;
      if (acc[type]) {
        acc[type].push(cur);
      } else {
        acc[type] = [cur];
      }
      return acc;
    }, []);
    handelGetLayerList(addArr2D.filter((e: any) => !!e));
  } else {
    treeLoading.value = false;
  }
};

// 获取图例筛选数据
const handelGetLayerList = (list: NodeType[][]) => {
  // 最新的需要展示的图层id集合
  list.forEach(group => {
    if (Array.isArray(group) && group.length) {
      const addIayerIdArr = group.map(e => e.layerId);
      const groupId = group[0].groupId;
      // 将地图上已有图层删除，解除source绑定，以更新source的tiles
      Object.keys(layerVectorCollection).forEach(layerId => {
        if (
          layerVectorCollection[layerId] &&
          layerVectorCollection[layerId].groupId === groupId
        ) {
          if (map.value.getLayer(layerId)) {
            map.value.removeLayer(layerId);
          }
          if (map.value.getLayer(layerId + 'line')) {
            map.value.removeLayer(layerId + 'line');
          }
        }
      });
      // 增加新的图层id记录
      addIayerIdArr.forEach(layerId => {
        layerVectorCollection[layerId + ''] = { groupId };
      });
      const layerIds: string[] = [];
      Object.keys(layerVectorCollection).forEach(layerId => {
        if (
          layerVectorCollection[layerId] &&
          layerVectorCollection[layerId].groupId === groupId
        ) {
          layerIds.push(layerId);
        }
      });
      const layerIdsStr = layerIds.join(',');
      // 更新source（依据groupId划分，每个分组共用source）
      if (map.value.getSource('sv-layerSource' + groupId)) {
        map.value.removeSource('sv-layerSource' + groupId);
      }
      map.value.addSource('sv-layerSource' + groupId, {
        type: 'vector',
        tiles: [
          `${baseURL}/SitesVision-system/map/vector/tile/${userInfo.userId}/${layerIdsStr}/{z}/{x}/{y}.pbf`
        ],
        promoteId: 'id'
      });
      // 更新source（依据groupId+layerId划分，每个图层一个source）
      // layerIds.forEach(layerId => {
      //   // 更新source
      //   if (map.value.getSource('sv-layerSource' + groupId + layerId)) {
      //     map.value.removeSource('sv-layerSource' + groupId + layerId);
      //   }
      //   map.value.addSource('sv-layerSource' + groupId + layerId, {
      //     type: 'vector',
      //     tiles: [
      //       `${baseURL}/SitesVision-system/map/vector/tile/${layerId}/{z}/{x}/{y}.pbf`
      //     ]
      //   });
      // });
      // 重新绘制图层
      Object.keys(layerVectorCollection).forEach(layerId => {
        if (
          layerVectorCollection[layerId] &&
          layerVectorCollection[layerId].groupId === groupId
        ) {
          const treeNode = getNode(layerId, treeData);
          treeNode.type === 10 &&
            handleCreatePointerLayer([], layerId, treeNode, groupId);
          treeNode.type === 30 &&
            handleCreatePolygonLayer([], layerId, treeNode, groupId);
          treeNode.type === 40 &&
            handleCreateHeatmapLayer([], layerId, treeNode, groupId);
        }
      });
    }
  });
  treeLoading.value = false;
};

// 处理图层数据，绘制图层
// 生成、更新点图层
const handleCreatePointerLayer = (
  data: any,
  layerId: string,
  treeNode: any,
  groupId: string
) => {
  // 添加图标图层
  map.value.addLayer({
    id: layerId + '',
    type: 'symbol',
    source: 'sv-layerSource' + groupId,
    // source: 'sv-layerSource' + groupId + layerId,
    'source-layer': layerId + '',
    layout: {
      'icon-image': layerId + '',
      'icon-size': treeNode.iconDisplayScale || 0.5,
      'icon-offset': [0, -20],
      'icon-allow-overlap': true,
      'text-field': ['get', 'attributes'], // 从数据中获取可是属性内容（后台已拼接好）
      'text-size': 12,
      'text-offset': [0, 2.5], // 调整文本位置
      'text-anchor': 'bottom', // 文本锚点
      'text-allow-overlap': true // 允许文字重叠
    },
    paint: {
      'text-color': '#000', // 文本颜色
      'text-halo-color': '#fff', // 光晕颜色
      'text-halo-width': 2, // 光晕宽度
      'icon-halo-color': '#ff1a1a',
      'icon-opacity': [
        'case',
        ['boolean', ['feature-state', 'hover'], false],
        1.5, // 悬停状态放大
        1 // 默认大小
      ],
      'text-opacity': [
        'case',
        ['boolean', ['feature-state', 'hover'], false],
        1.5,
        1
      ]
    },
    minzoom: treeNode.zoomLevelMin || 3,
    maxzoom: treeNode.zoomLevelMax || 18
  });

  // 创建、收集图层，增加鼠标手势
  if (layerVectorCollection[layerId]) {
    map.value.on('mouseenter', [layerId], () => {
      map.value.setCursor('pointer');
    });
    map.value.on('mouseleave', [layerId], () => {
      map.value.setCursor('');
    });
    // 点击打开点位详情弹窗
    map.value.on('click', layerId, (e: any) => {
      e.preventDefault(); // 阻止事件继续传播
      // 强化拦截逻辑
      if (e.originalEvent) e.originalEvent.stopPropagation();
      if (e.stopPropagation) e.stopPropagation();
      if (treeNode.isConfigAttribute === 1) {
        e.features[0].properties.layerId = e.features[0].properties.layerid;
        e.features[0].properties.layerType = e.features[0].properties.layertype;
        e.features[0].properties.apiList = treeNode.apiList;
        layerInfoFeature.value = e.features[0];
        !layerInfoDrawer.value && (layerInfoDrawer.value = true);
        MPLayerInfoDrawer.value = false; // 关闭点位标记，点位信息录入抽屉
        ReportLayerInfoDrawer.value = false; // 关闭区域报告，点位信息录入抽屉
      }
    });
  }
};

// 生成、更新多边形图层
const handleCreatePolygonLayer = (
  data: any,
  layerId: string,
  treeNode: any,
  groupId: string
) => {
  map.value.addLayer(
    {
      id: layerId + '',
      type: 'fill',
      source: 'sv-layerSource' + groupId,
      // source: 'sv-layerSource' + groupId + layerId,
      'source-layer': layerId + '',
      paint: {
        'fill-color': treeNode.fillColor || '#ff0000'
      },
      minzoom: treeNode.zoomLevelMin || 3,
      maxzoom: treeNode.zoomLevelMax || 18
    },
    'backgroundLayer'
  );
  map.value.addLayer(
    {
      id: layerId + 'line',
      type: 'line',
      source: 'sv-layerSource' + groupId,
      // source: 'sv-layerSource' + groupId + layerId,
      'source-layer': layerId + '',
      paint: {
        'line-color': treeNode.borderColor || '#ff0000',
        'line-width': treeNode.borderThickness || 1,
        'line-dasharray': [5, treeNode.borderLine === 'line' ? 0 : 5]
      },
      minzoom: treeNode.zoomLevelMin || 3,
      maxzoom: treeNode.zoomLevelMax || 18
    },
    'backgroundLayer'
  );
  // 创建、收集图层，增加鼠标手势
  if (layerVectorCollection[layerId]) {
    map.value.on('mouseenter', [layerId], () => {
      map.value.setCursor('pointer');
    });
    map.value.on('mouseleave', [layerId], () => {
      map.value.setCursor('');
    });
    // 点击打开点位详情弹窗
    map.value.on('click', layerId, (e: any) => {
      const ti = setTimeout(() => {
        if (!!e.defaultPrevented || !!e._defaultPrevented) {
          return;
        } else {
          const fnc = (feature: any) => {
            if (treeNode.isConfigAttribute === 1) {
              const centerPoint = calculateCenter(
                feature.geometry.coordinates[0]
              ) as any;
              feature.properties.layerId = feature.properties.layerid;
              feature.properties.layerType = feature.properties.layertype;
              feature.properties.isReport = treeNode.isReport;
              feature.properties.apiList = treeNode.apiList;
              layerInfoFeature.value = feature;
              layerInfoFeature.value.properties.centerPoint = centerPoint;
              !layerInfoDrawer.value && (layerInfoDrawer.value = true);
              MPLayerInfoDrawer.value = false; // 关闭标记，图层信息录入抽屉
              ReportLayerInfoDrawer.value = false; // 关闭区域报告，点位信息录入抽屉
            }
          };
          const features = map.value.queryRenderedFeatures(e.point).filter(
            (item: any) => item.layer.id.indexOf('gl-draw-polygon') <= -1 // 忽略面图层范围编辑用相关图层
          );
          if (features.length > 1) {
            popupPolygonListApp.value?.unmount();
            mapboxPopup && mapboxPopup.remove();
            const container = document.createElement('div');
            popupPolygonListApp.value = createApp(PopupPolygonList, {
              features: features,
              handleClick: (feature: any) => {
                fnc(feature);
                mapboxPopup && mapboxPopup.remove();
              }
            });
            popupPolygonListApp.value.mount(container);
            mapboxPopup = new mapboxgl.Popup()
              .setLngLat(e.lngLat) // 使用省的中心坐标
              .setDOMContent(container)
              .addTo(map.value);
          } else {
            fnc(features[0]);
          }
        }
        clearTimeout(ti);
      }, 20);
    });
  }
};

// 生成、更新热力图层
const handleCreateHeatmapLayer = (
  data: any,
  layerId: string,
  treeNode: any,
  groupId: string
) => {
  map.value.addLayer(
    {
      id: layerId + '',
      type: 'heatmap',
      source: 'sv-layerSource' + groupId,
      'source-layer': layerId + '',
      paint: {
        'heatmap-weight': treeNode.weight ? JSON.parse(treeNode.weight) : [],
        'heatmap-intensity': treeNode.intensity
          ? JSON.parse(treeNode.intensity)
          : [],
        'heatmap-color': treeNode.color ? JSON.parse(treeNode.color) : [],
        'heatmap-radius': treeNode.weight ? JSON.parse(treeNode.radius) : [],
        'heatmap-opacity': treeNode.weight ? JSON.parse(treeNode.opacity) : []
      },
      minzoom: treeNode.zoomLevelMin || 3,
      maxzoom: treeNode.zoomLevelMax || 18
    },
    'backgroundLayer'
  );

  // TODO: 地图放到到一定级别，比如 zoom <= 9 后隐藏热力图层（minzoom、maxzoom控制），数据由 circle 点圆图层代替显示
  map.value.addLayer({
    id: layerId + 'line',
    type: 'circle',
    source: 'sv-layerSource' + groupId,
    'source-layer': layerId + '',
    paint: {
      'circle-radius': treeNode.heatmapCircleRadius
        ? JSON.parse(treeNode.heatmapCircleRadius)
        : [],
      'circle-color': treeNode.heatmapCircleColor
        ? JSON.parse(treeNode.heatmapCircleColor)
        : [],
      'circle-stroke-color': 'white',
      'circle-stroke-width': 1,
      'circle-opacity': [
        'interpolate',
        ['linear'],
        ['zoom'],
        parseInt(treeNode.heatmapCircleMinzoom),
        0.2,
        17,
        1
      ]
    },
    minzoom: parseInt(treeNode.heatmapCircleMinzoom),
    maxzoom: 18
  });
};

// 处理 node 点击
const handleNodeClick = (data: any, node: any, c: any, d: any) => {
  // if (data.level !== 1) {
  // 点击禁用/解除禁用功能关闭，与树节点check冲突，2025-06-11
  if (data.level === 100) {
    data.disabled = !data.disabled;
    if (data.disabled && node.checked) {
      node.checked = false;
      handleNodeCheck();
    }

    const disabledArr = getDisabled(treeData);
    const selected = filterTreeRef
      .value!.getCheckedNodes()
      .filter(e => (e as NodeType).level !== 1) as NodeType[];
    recordUserLayers({
      layerIds: selected.map(e => e.sourceId).join(','),
      userId: userInfo.userId,
      disableLayerId: disabledArr.join(',')
    });
  }
};

// 处理图层额外设置
const parentLabel = ref<string>('');
const layerLabel = ref<string>('');
const layerSetVisionList = ref<any[]>([]);
const showLayerSet = ref<boolean>(false);
const handleLayerSet = (node: any, data: any) => {
  if (layerLabel.value === data.label) {
    showLayerSet.value = !showLayerSet.value;
    layerLabel.value = '';
    parentLabel.value = '';
  } else {
    showLayerSet.value = true;
    parentLabel.value = node.parent.label;
    layerLabel.value = data.label;
    getLayerSetVisionList(data.layerId);
  }
};

// 获取图层可视属性设置列表
const getLayerSetVisionList = (layerId: number) => {
  getVisualAttributesInfo({
    layerId,
    userId: userInfo.userId
  }).then(res => {
    if (res.code === 200) {
      layerSetVisionList.value = res.data.map((e: any) => {
        e.isChoose = e.isChoose === 1;
        e.layerId = layerId;
        return e;
      });
    }
  });
};

// 保存图层可视属性设置列表
const handleSaveLayerSetVisionList = () => {
  if (
    Array.isArray(layerSetVisionList.value) &&
    layerSetVisionList.value.length
  ) {
    addLayersAttribute({
      layerId: layerSetVisionList.value[0].layerId,
      userId: userInfo.userId,
      attribute: layerSetVisionList.value
        .filter((a: any) => a.isChoose)
        .map((e: any) => e.id)
        .join(',')
    }).then(res => {
      if (res.code === 200) {
        ElMessage.success('保存成功');
        showLayerSet.value = false;
        const treeNode = getNode(
          layerSetVisionList.value[0].layerId,
          filterTreeRef.value?.data
        );
        filterTreeRef.value!.setChecked(treeNode.id, false, true);
        const ti = setTimeout(() => {
          filterTreeRef.value!.setChecked(treeNode.id, true, true);
          clearTimeout(ti);
        }, 50);
      }
    });
  }
};
</script>
<script lang="ts">
export default {
  name: 'ToolLayerFilter'
};
</script>

<template>
  <div class="filter-tree-container">
    <div class="filter-tree-box">
      <el-tree
        :ref="val => (filterTreeRef = val)"
        v-loading="treeLoading"
        class="layer-filter-tree"
        :data="treeData"
        :default-expanded-keys="defaultExpandedKeys"
        :default-checked-keys="defaultCheckedKeys"
        node-key="id"
        :props="{
          disabled: data => data.disabled,
          children: 'children',
          label: 'label' // 关键配置
        }"
        show-checkbox
        @check-change="handleNodeCheck"
        @node-click="handleNodeClick"
      >
        <template #default="{ node, data }">
          <div class="tree-node-item">
            <el-image
              v-if="!!data.treeNodeIcon && data.type === 10"
              :src="data.treeNodeIcon"
              style="height: 30px"
            />
            <span :class="{ 'label-disabled': data.disabled }">{{
              node.label
            }}</span>
            <el-icon
              v-if="data.type === 10"
              :size="16"
              color="#333"
              @click.stop="handleLayerSet(node, data)"
            >
              <MoreFilled
            /></el-icon>
          </div>
        </template>
      </el-tree>
      <div v-show="showLayerSet" class="layer-set">
        <div class="mg-b-10 layer-set-header">
          <el-tag size="small">{{ parentLabel }} / {{ layerLabel }}</el-tag>
          <span @click="handleSaveLayerSetVisionList">保存</span>
        </div>
        <div class="layer-set-item__container">
          <div class="layer-set-item__header">设置可视属性</div>
          <div class="layer-set-item__content">
            <el-table :data="layerSetVisionList" size="small">
              <el-table-column prop="name" label="选择" width="45">
                <template #default="scope">
                  <el-checkbox
                    v-model="scope.row.isChoose"
                    size="small"
                  ></el-checkbox>
                </template>
              </el-table-column>
              <el-table-column
                prop="attributeName"
                label="属性名称"
                min-width="120"
                show-overflow-tooltip
              />
            </el-table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.filter-tree-container {
  > .filter-tree-box {
    display: flex;
    justify-content: flex-start;
    align-items: flex-start;

    > .el-tree {
      width: 265px;
      max-height: 400px;
      overflow: auto;
    }
    > .layer-set {
      width: 240px;
      padding: 10px 0 10px 10px;
      height: 400px;
      overflow: auto;
      border-left: 1px solid #d3d3d3;

      > .layer-set-header {
        display: flex;
        justify-content: space-between;
        align-items: center;

        > span:nth-child(2) {
          cursor: pointer;
          color: #333;
          font-size: 12px;
          &:hover {
            color: #409eff;
            text-decoration: underline;
          }
        }
      }

      > .layer-set-item__container {
        width: 100%;
        height: auto;
        border: 1px solid #ebebeb;
        border-radius: 5px;

        > .layer-set-item__header {
          height: 30px;
          font-size: 12px;
          color: #646464;
          line-height: 30px;
          padding: 0 10px;
          background-color: #f5f5f5;
          border-bottom: 1px solid #ebebeb;
        }

        > .layer-set-item__content {
          padding: 10px;
        }
      }
    }
  }
}
.layer-filter-tree {
  padding: 8px 0;
  background-color: #ffffff00;

  .tree-node-item {
    @include flex(row, flex-start, center);
    padding: 2px 10px 2px 0;
    font-size: 13px;
    width: 100%;

    > .el-image {
      margin-right: 10px;
    }

    > i {
      margin-left: auto;
      opacity: 0;
      transition: all 0.3s;
    }

    &:hover {
      > i {
        opacity: 1;
      }
    }
  }

  .label-disabled {
    color: #adafb5;
    //text-decoration: line-through;
  }

  &::v-deep {
    .el-tree-node__content {
      height: fit-content !important;
    }

    .el-checkbox__input.is-disabled .el-checkbox__inner {
      background-color: #dbdbdb;
      border-color: #adafb5;
      cursor: not-allowed;
    }
  }
}
</style>
