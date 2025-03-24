<!-- 图例筛选 -->
<script setup lang="ts">
import type { ElTree } from 'element-plus';
import { getLegendList, handleGetLayerData } from '@/apis/user';
import {
  CreateImgMarkerLayer,
  createMapImage,
  map,
  mapLoadHandleFnc,
  layerCollection,
  pointInfoDrawer,
  MPPointInfoDrawer,
  pointFeature
} from '@/views/Map/utils';
import { basicStore } from '@/pinia';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import SvDrawer from '@comps/PublicGlobal/SvDrawer.vue';
import InfoPointLayerItem from '@/views/Map/components/InfoPointLayerItem.vue';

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

// 获取图例筛选列表
const handleGetLegendList = () => {
  getLegendList({
    cusNo: userInfo.cusNo || ''
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      // 生成筛选树
      data.forEach((t1: any, i1: number) => {
        if (i1 === 0) {
          defaultExpandedKeys.length = 0;
          defaultCheckedKeys.length = 0;
          defaultExpandedKeys.push(t1.id);
        }
        // 群组
        const root: any = {
          id: t1.id,
          label: t1.groupName,
          level: 1,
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
              layerId: t2.id // mapbox 图层的Id，用于删除、加载（用图层id）
            };
            root.children.push(item);
            if (i1 === 0) {
              defaultCheckedKeys.push(item.id);
            }
            // 地图提前加载图标
            createMapImage(`${item.mapLoadImgId}`, item.mapLoadImgUrl);
          });
        }
        treeData.push(root); // 门店选项插入树形目录
        // 默认选中第一个群组所有图层，并创建对应图层展示数据
        if (i1 === 0) {
          const watcher = watch(
            () => filterTreeRef.value,
            val => {
              if (val) {
                nextTick(() => {
                  filterTreeRef.value!.setCheckedKeys(defaultCheckedKeys);
                  nextTick(handleNodeClick());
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
      // 地图拖拽时，清除记忆选中的图层，重新加载数据
      map.value.on('dragend', e => {
        checkedNodes.length = 0; // 清除记忆的选中节点，全量更新图层
        if (treeLoading.value) {
          // 如果图例筛选正在查找数据，则等待加载完成再执行操作
          !!treeFilterWatcher.value && treeFilterWatcher.value(); // 移除监听器
          treeFilterWatcher.value = watch(treeLoading, val => {
            if (!val) {
              nextTick(() => {
                handleNodeClick();
                !!treeFilterWatcher.value && treeFilterWatcher.value(); // 移除监听器
              });
            }
          });
        } else {
          handleNodeClick();
        }
      });
    }
  });
};
mapLoadHandleFnc.push(handleGetLegendList);

// 处理 tree 选中与删除
const handleNodeClick = () => {
  treeLoading.value = true;
  const selected = filterTreeRef
    .value!.getCheckedNodes()
    .filter(e => (e as NodeType).level !== 1) as NodeType[];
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

  // 删除图层
  delArr.forEach((e: NodeType) => {
    const { layerId } = e;
    if (layerCollection[layerId]) {
      layerCollection[layerId].features.length = 0;
      layerCollection[layerId].changeFeatures();
    }
  });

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
      layerId
    };
    promiseList.push(
      handleGetLayerData(params).then(res => {
        const { code, data } = res;
        if (code === 200) {
          const data2D = data.reduce((acc: any, cur: any) => {
            const _layerId = cur.layerId || 'missingLayerId ';
            if (acc[_layerId]) {
              acc[_layerId].push(cur);
            } else {
              acc[_layerId] = [cur];
            }
            return acc;
          }, {});
          for (const [_layerId, items] of Object.entries(data2D)) {
            handleCreateLayer(items, _layerId);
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
const handleCreateLayer = (data: any, layerId: string) => {
  // 创建、收集图层，增加鼠标手势
  if (!layerCollection[layerId]) {
    layerCollection[layerId] = new CreateImgMarkerLayer(
      layerId,
      {
        'icon-opacity': 1
      },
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

  layerCollection[layerId].features = data.map((e: any) => ({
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
  }));
  layerCollection[layerId]?.changeFeatures();
};
</script>
<script lang="ts">
export default {
  name: 'ToolLayerFilter'
};
</script>

<template>
  <div class="filter-tree-container">
    <el-tree
      ref="filterTreeRef"
      v-loading="treeLoading"
      class="layer-filter-tree"
      :data="treeData"
      :default-expanded-keys="defaultExpandedKeys"
      :default-checked-keys="defaultCheckedKeys"
      node-key="id"
      :props="defaultProps"
      show-checkbox
      @check="handleNodeClick"
    >
      <template #default="{ node, data }">
        <el-tooltip effect="dark" :content="node.label" placement="right">
          <div class="tree-node-item">
            <el-image
              v-if="!!data.treeNodeIcon"
              :src="data.treeNodeIcon"
              style="height: 30px"
            />
            <span>{{ node.label }}</span>
          </div>
        </el-tooltip>
      </template>
    </el-tree>
    <SvDrawer v-model="pointInfoDrawer" title="信息详情" :width="450">
      <info-point-layer-item :feature="pointFeature" />
    </SvDrawer>
  </div>
</template>

<style scoped lang="scss">
.filter-tree-container {
  max-height: 400px;
  overflow: auto;
}
.layer-filter-tree {
  padding: 8px 0;
  background-color: #ffffff00;

  .tree-node-item {
    @include flex(row, flex-start, center);
    padding: 2px 0;
    font-size: 13px;

    > .el-image {
      margin-right: 10px;
    }
  }

  &::v-deep {
    .el-tree-node__content {
      height: fit-content !important;
    }
  }
}
</style>
