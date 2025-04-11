<!-- 图层筛选 -->
<script setup lang="ts">
import type { ElTree } from 'element-plus';
import {
  getLegendList,
  handleGetLayerData,
  recordUserLayers,
  getVisualAttributesInfo,
  addLayersAttribute
} from '@/apis/user';
import {
  CreateImgMarkerLayer,
  createMapImage,
  map,
  mapLoadHandleFnc,
  layerCollection,
  layerInfoDrawer,
  MPLayerInfoDrawer,
  layerInfoFeature,
  CreateLineLayer,
  CreateFillLayer,
  ReportLayerInfoDrawer
} from '@/views/Map/utils';
import { basicStore } from '@/pinia';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import SvDrawer from '@comps/PublicGlobal/SvDrawer.vue';
import LayerFeaturesItemInfo from '@/views/Map/components/LayerFeaturesItemInfo.vue';
import { calculateCenter } from '@/utils';
import { Marker, MarkerOptions } from 'mapbox-gl';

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
  children?: NodeType[];
};
const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL.split('.cn/');
const fileUrl = `${baseURLArr[0]}.cn/`;
// const layerCollection: { [key: string]: CreateImgMarkerLayer } = {}; // 图层实例合集

const userInfo = basicStore.getUserInfo();
const filterTreeRef = ref<InstanceType<typeof ElTree>>();
const treeData = reactive<NodeType[]>([]);
const defaultExpandedKeys = reactive<number[]>([]); // 默认展开的节点
const defaultCheckedKeys = reactive<number[]>([]); // 默认选中的节点
const checkedNodes = reactive<NodeType[]>([]); // 当前选中的节点
const treeLoading = ref(false); // 数据查询中执行加载动画，避免操作时序问题
const treeFilterWatcher = ref<any>();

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
              fillColor: t2.fillColor // 填充图层30 - 填充颜色
            };
            root.children.push(item);
            if (t2.isChoose === 1) {
              defaultCheckedKeys.push(item.id);
              defaultExpandedKeys.indexOf(t1.id) < 0 &&
                defaultExpandedKeys.push(t1.id);
            }
            // 地图提前加载图标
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
              nextTick(handleNodeCheck());
              watcher();
            });
          }
        },
        {
          immediate: true
        }
      );
      // 地图拖拽时、缩放结束后，清除记忆选中的图层，重新加载数据
      map.value.on('dragend', e => {
        checkedNodes.length = 0; // 清除记忆的选中节点，全量更新图层
        if (treeLoading.value && filterTreeRef.value) {
          // 如果图例筛选正在查找数据，则等待加载完成再执行操作
          !!treeFilterWatcher.value && treeFilterWatcher.value(); // 移除监听器
          treeFilterWatcher.value = watch(treeLoading, val => {
            if (!val) {
              nextTick(() => {
                handleNodeCheck();
                !!treeFilterWatcher.value && treeFilterWatcher.value(); // 移除监听器
              });
            }
          });
        } else if (filterTreeRef.value) {
          handleNodeCheck();
        }
      });
      map.value.on('zoomend', e => {
        checkedNodes.length = 0; // 清除记忆的选中节点，全量更新图层
        if (treeLoading.value && filterTreeRef.value) {
          // 如果图例筛选正在查找数据，则等待加载完成再执行操作
          !!treeFilterWatcher.value && treeFilterWatcher.value(); // 移除监听器
          treeFilterWatcher.value = watch(treeLoading, val => {
            if (!val) {
              nextTick(() => {
                handleNodeCheck();
                !!treeFilterWatcher.value && treeFilterWatcher.value(); // 移除监听器
              });
            }
          });
        } else if (filterTreeRef.value) {
          handleNodeCheck();
        }
      });
    }
  });
};
mapLoadHandleFnc.push(handleGetLegendList);

// 处理 tree 选中与删除
const handleNodeCheck = () => {
  treeLoading.value = true;
  const disabledArr = getDisabled(treeData);
  const selected = filterTreeRef
    .value!.getCheckedNodes()
    .filter(e => (e as NodeType).level !== 1) as NodeType[];

  // 后台记录当前选中、禁用的图层id
  recordUserLayers({
    layerId: selected.map(e => e.sourceId).join(','),
    disableLayerId: disabledArr.join(','),
    userId: userInfo.userId
  });

  // 如果 没有任何选中的图层，则清除所有图层数据
  if (selected.length === 0) {
    Object.keys(layerCollection).forEach(key => {
      // 删除点位图层的tag标记
      layerCollection[key].clearMarker();
      layerCollection[key].features.length = 0;
      layerCollection[key].changeFeatures();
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
    if (layerCollection[layerId]) {
      // 删除点位图层的tag标记
      layerCollection[layerId].clearMarker();
      layerCollection[layerId].features.length = 0;
      layerCollection[layerId].changeFeatures();

      // 填充图层的边框线也要删除
      if (layerCollection[layerId + 'line']) {
        layerCollection[layerId + 'line'].features.length = 0;
        layerCollection[layerId + 'line'].changeFeatures();
      }
    }
  });

  if (Array.isArray(addArr) && addArr.length > 0) {
    // 依据type归类，合并请求数据
    const addArr2D = addArr.reduce((acc: any, cur: any) => {
      const type = cur.type;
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
  const promiseList: any[] = [];
  list.forEach(e => {
    const layerId = e.map(a => a.layerId).join(','); // 可查询多个图层
    const nw = map.value.getBounds().getNorthWest();
    const se = map.value.getBounds().getSouthEast();
    const ne = map.value.getBounds().getNorthEast();
    const sw = map.value.getBounds().getSouthWest();
    let latitude, minimumLatitude, longitude, minimumLongitude;
    latitude = Math.max(nw.lat, se.lat);
    minimumLatitude = Math.min(nw.lat, se.lat);
    longitude = Math.max(nw.lng, se.lng);
    minimumLongitude = Math.min(nw.lng, se.lng);

    const params = {
      latitude,
      longitude,
      minimumLatitude,
      minimumLongitude,
      geometry: `[[${nw.lng},${nw.lat}],[${ne.lng},${ne.lat}],[${se.lng},${se.lat}],[${sw.lng},${sw.lat}]]`,
      layerId,
      zoomLevel: map.value.getZoom(),
      userId: userInfo.userId
    };
    promiseList.push(
      handleGetLayerData(params).then(res => {
        const { code, data } = res;
        if (code === 200) {
          if (Array.isArray(data) && data.length > 0) {
            const data2D = data.reduce((acc: any, cur: any) => {
              const _layerId = cur.layerId || 'missingLayerId';
              if (acc[_layerId]) {
                acc[_layerId].push(cur);
              } else {
                acc[_layerId] = [cur];
              }
              return acc;
            }, {});
            for (const [_layerId, items] of Object.entries(data2D)) {
              handleCreateLayer(items, _layerId, items[0].layerType);
            }
          } else {
            const delArr = layerId.split(',');
            // 删除图层
            delArr.forEach((e: string) => {
              if (layerCollection[e]) {
                // 删除点位图层的tag标记
                layerCollection[e].clearMarker();
                layerCollection[e].features.length = 0;
                layerCollection[e].changeFeatures();

                // 填充图层的边框线也要删除
                if (layerCollection[e + 'line']) {
                  layerCollection[e + 'line'].features.length = 0;
                  layerCollection[e + 'line'].changeFeatures();
                }
              }
            });
          }
        }
        return res;
      })
    );
  });
  Promise.all(promiseList).finally(() => {
    treeLoading.value = false;
  });
};

// 处理图层数据，绘制图层
const handleCreateLayer = (data: any, layerId: string, layerType: number) => {
  layerType === 10 && handleCreatePointerLayer(data, layerId);
  layerType === 30 && handleCreatePolygonLayer(data, layerId);
};

// 生成、更新点图层
const handleCreatePointerLayer = (data: any, layerId: string) => {
  // 创建、收集图层，增加鼠标手势
  if (!layerCollection[layerId]) {
    layerCollection[layerId] = new CreateImgMarkerLayer(
      layerId,
      {
        'icon-opacity': 1
      },
      '', // 不指定图层统一icon，由点位 Feature 数据自定义icon
      data[0].displayScale || 0.5
    );
    map.value.on('mouseenter', [layerId], () => {
      map.value.setCursor('pointer');
    });
    map.value.on('mouseleave', [layerId], () => {
      map.value.setCursor('');
    });
    // 点击打开点位详情弹窗
    map.value.on('click', layerId, (e: any) => {
      layerInfoFeature.value = e.features[0];
      !layerInfoDrawer.value && (layerInfoDrawer.value = true);
      MPLayerInfoDrawer.value = false; // 关闭点位标记，点位信息录入抽屉
      ReportLayerInfoDrawer.value = false; // 关闭区域报告，点位信息录入抽屉
    });
  }
  layerCollection[layerId].features = data.map((e: any) => {
    return {
      type: 'Feature',
      properties: {
        id: e.id,
        layerId,
        avg: 10,
        icon: layerId, // 由图层id注册的图片
        layerType: e.layerType,
        sourceData: e
      },
      geometry: {
        type: 'Point',
        coordinates: [e.longtitude, e.latitude]
      }
    };
  });
  layerCollection[layerId]?.changeFeatures();

  // 添加标记
  // 先清除再添加
  layerCollection[layerId].clearMarker();
  layerCollection[layerId].marker = data.map((e: any) => {
    let tagMarker;
    if (Array.isArray(e.attributeList) && e.attributeList.length) {
      const ele = document.createElement('div');
      ele.setAttribute('class', 'pointer-layer-remark');
      const option: MarkerOptions = {
        element: ele,
        anchor: 'left',
        offset: [-75, 28]
      };
      ele.innerText = e.attributeList.reduce((acc: any, cur: any) => {
        return acc ? acc + ',' + e[cur.joinColName] : acc + e[cur.joinColName];
      }, '');
      tagMarker = new Marker(option)
        .setLngLat([e.longtitude, e.latitude])
        .addTo(map.value);
    }
    return tagMarker;
  });
};

// 生成、更新多边形图层
// 递归找出树形列表某个节点的数据
const getNode = (layerId: string, treeData: any[]) => {
  for (let i = 0; i < treeData.length; i++) {
    const node = treeData[i];
    if (node.layerId === parseInt(layerId)) {
      return node;
    } else if (node.children && node.children.length > 0) {
      const result = getNode(layerId, node.children);
      if (result) {
        return result;
      }
    }
  }
};

const handleCreatePolygonLayer = (data: any, layerId: string) => {
  const treeNode = getNode(layerId, treeData);
  // 创建、收集图层，增加鼠标手势
  if (!layerCollection[layerId]) {
    layerCollection[layerId + 'line'] = new CreateLineLayer(
      layerId + 'line',
      {
        'line-color': treeNode.borderColor || '#ff0000',
        'line-width': treeNode.borderThickness || 1,
        'line-dasharray': [5, treeNode.borderLine === 'line' ? 0 : 5]
      },
      'backgroundLayer'
    );
    layerCollection[layerId] = new CreateFillLayer(
      layerId,
      {
        'fill-color': treeNode.fillColor || '#ff0000'
      },
      'backgroundLayer'
    );
    map.value.on('mouseenter', [layerId], () => {
      map.value.setCursor('pointer');
    });
    map.value.on('mouseleave', [layerId], () => {
      map.value.setCursor('');
    });
    // 点击打开点位详情弹窗
    map.value.on('click', layerId, (e: any) => {
      const centerPoint = calculateCenter(
        e.features[0].geometry.coordinates[0]
      ) as any;
      layerInfoFeature.value = e.features[0];
      layerInfoFeature.value.properties.centerPoint = centerPoint;
      !layerInfoDrawer.value && (layerInfoDrawer.value = true);
      MPLayerInfoDrawer.value = false; // 关闭标记，图层信息录入抽屉
      ReportLayerInfoDrawer.value = false; // 关闭区域报告，点位信息录入抽屉
    });
  }

  layerCollection[layerId].features = data.map((e: any) => ({
    type: 'Feature',
    properties: {
      id: e.id,
      layerId,
      avg: 10,
      // icon: layerId, // 由图层id注册的图片
      layerType: e.layerType,
      sourceData: e
    },
    geometry: {
      type: 'Polygon',
      coordinates: e.location ? JSON.parse(e.location) : []
    }
  }));
  layerCollection[layerId + 'line'].features = data.map((e: any) => ({
    type: 'Feature',
    properties: {
      id: e.id,
      layerId,
      avg: 10,
      // icon: layerId, // 由图层id注册的图片
      layerType: e.layerType,
      sourceData: e
    },
    geometry: {
      type: 'Polygon',
      coordinates: e.location ? JSON.parse(e.location) : []
    }
  }));
  layerCollection[layerId]?.changeFeatures();
  layerCollection[layerId + 'line']?.changeFeatures();
};

// 处理 node 点击
const handleNodeClick = (data: any, node: any, c: any, d: any) => {
  if (data.level !== 1) {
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
      layerId: selected.map(e => e.sourceId).join(','),
      userId: userInfo.userId,
      disableLayerId: disabledArr.join(',')
    });
  }
};

// 处理图层删除后数据更新
const handleFeaturesItemDel = () => {
  checkedNodes.length = 0;
  layerInfoDrawer.value = false;
  handleNodeCheck();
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
        ref="filterTreeRef"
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
        @check="handleNodeCheck"
        @node-click="handleNodeClick"
      >
        <template #default="{ node, data }">
          <el-tooltip effect="dark" :content="node.label" placement="right">
            <div class="tree-node-item">
              <el-image
                v-if="!!data.treeNodeIcon"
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
                ><MoreFilled
              /></el-icon>
            </div>
          </el-tooltip>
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
    <SvDrawer v-model="layerInfoDrawer" title="信息详情" :width="450">
      <LayerFeaturesItemInfo
        :feature="layerInfoFeature"
        @del-success="handleFeaturesItemDel"
      />
    </SvDrawer>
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
