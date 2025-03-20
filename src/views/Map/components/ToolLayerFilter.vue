<!-- 图例筛选 -->
<script setup lang="ts">
import type { ElTree } from 'element-plus';
import { getLegendList, handleGetLayerData } from '@/apis/user';
import {
  CreateImgMarkerLayer,
  createMapImage,
  map,
  mapLoadHandleFnc,
  layerCollection
} from '@/views/Map/utils';
import { basicStore } from '@/pinia';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import { storage } from '@/utils';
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
const pointFeature = ref<any>({ properties: { type: 0 } }); // 点位图层点位geo数据
const pointDrawer = ref<boolean>(false); // 点位图层点位信息展示抽屉
const treeFilterWatcher = ref<any>();

// 获取图例筛选列表
const handleGetLegendList = () => {
  getLegendList({
    cusNo: userInfo.cusNo || ''
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      // 添加机会点筛选项
      if (data.ownerBrands.length > 0) {
        const root: any = {
          id: 10000,
          label: '机会项目',
          level: 1,
          children: []
        };
        data.ownerBrands.map((m: any, i: number) => {
          const item = {
            id: 11000 + i,
            type: 2, // 图标类型 - 机会点
            label: m.cnName, // 树形节点名称
            level: 2,
            brandCode: m.brandCode, // 机会项目类型
            treeNodeIcon: m.siteIcon, // 树形节点图标加载路径
            mapLoadImgUrl: fileUrl + m.siteIcon, // 地图加载图标资源地址
            mapLoadImgId: 2 + m.brandCode, // mapbox 图标Id
            sourceId: 'sourceID' + 2 + m.brandCode, // mapbox 图层的数据源Id，用于删除、加载
            layerId: 'layerID' + 2 + m.brandCode // mapbox 图层的Id，用于删除、加载
          };
          root.children.push(item);
          // 地图提前加载图标
          createMapImage(`${item.mapLoadImgId}`, item.mapLoadImgUrl);
        });
        treeData.push(root); // 机会点选项插入树形目录
      }
      // 添加门店筛选项
      if (data.ownerBrands.length > 0) {
        defaultExpandedKeys.length = 0;
        defaultCheckedKeys.length = 0;
        defaultExpandedKeys.push(20000);
        const root: any = {
          id: 20000,
          label: '门店',
          level: 1,
          children: []
        };
        data.ownerBrands.map((m: any, i: number) => {
          const item = {
            id: 21000 + i,
            type: 3, // 图标类型 - 门店
            label: m.cnName, // 树形节点名称
            level: 2,
            brandCode: m.brandCode, // 门店类型
            treeNodeIcon: m.storeIcon, // 树形节点图标加载路径
            mapLoadImgUrl: fileUrl + m.storeIcon, // 地图加载图标标记
            mapLoadImgId: 3 + m.brandCode, // mapbox 图标Id
            sourceId: 'sourceID' + 3 + m.brandCode, // mapbox 图层的数据源Id，用于删除、加载
            layerId: 'layerID' + 3 + m.brandCode // mapbox 图层的Id，用于删除、加载
          };
          defaultCheckedKeys.push(item.id);
          root.children.push(item);
          // 地图提前加载图标
          createMapImage(`${item.mapLoadImgId}`, item.mapLoadImgUrl);
        });
        treeData.push(root); // 门店选项插入树形目录
        // 默认选中所以门店，并创建对应图层展示数据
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
      // 添加竞品筛选项
      if (data.competitorList.length > 0) {
        const root: any = {
          id: 30000,
          label: '关注品牌',
          level: 1,
          children: []
        };
        data.competitorList.map((m: any, i: number) => {
          const item = {
            id: 31000 + i,
            type: 1, // 图标类型 - 竞品
            label: m.cnName, // 树形节点名称
            level: 2,
            brandCode: m.brandCode, // 竞品类型
            treeNodeIcon: m.storeIcon, // 树形节点图标加载路径
            mapLoadImgUrl: fileUrl + m.storeIcon, // 地图加载图标标记
            mapLoadImgId: 1 + m.brandCode, // mapbox 图标Id
            sourceId: 'sourceID' + 1 + m.brandCode, // mapbox 图层的数据源Id，用于删除、加载
            layerId: 'layerID' + 1 + m.brandCode // mapbox 图层的Id，用于删除、加载
          };
          root.children.push(item);
          // 地图提前加载图标
          createMapImage(`${item.mapLoadImgId}`, item.mapLoadImgUrl);
        });
        treeData.push(root); // 竞品选项插入树形目录
      }
      // 添加商圈筛选项
      if (data.tABusTypeList.length > 0) {
        const root: any = {
          id: 40000,
          label: '网点规划',
          level: 1,
          children: []
        };
        data.tABusTypeList.map((m: any, i: number) => {
          const item = {
            id: 41000 + i,
            type: 4,
            label: m.type_Name, // 树形节点名称
            level: 2,
            brandCode: m.dict_Code, // 商圈类型
            sourceId: 'sourceID' + 4 + m.dict_Code, // mapbox 图层的数据源Id，用于删除、加载
            layerId: 'layerID' + 4 + m.dict_Code // mapbox 图层的Id，用于删除、加载
          };
          root.children.push(item);
        });
        treeData.push(root); // 网点规划选项插入树形目录
      }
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
    const brandCodes = e.map(a => a.brandCode).join(',');
    const type = e[0].type as number;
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
      type,
      cusNo: userInfo.cusNo || '',
      geometry: `[[${nw.lng},${nw.lat}],[${ne.lng},${ne.lat}],[${se.lng},${se.lat}],[${sw.lng},${sw.lat}]]`,
      city: storage.getSession('currentPosition').value.city,
      positionID: userInfo.positionID,
      brandId: ''
    };
    if ([1, 2, 3].some(e => e === type)) {
      params.brandId = brandCodes;
    }

    promiseList.push(
      handleGetLayerData(params).then(res => {
        const { code, data } = res;
        if (code === 200) {
          const data2D = data.reduce((acc: any, cur: any) => {
            // TODO: 点位图层根据 brandCode 升级二维，要改成字段指定
            const brandCode = cur.brandCode || 'missingBrand ';
            if (acc[brandCode]) {
              acc[brandCode].push(cur);
            } else {
              acc[brandCode] = [cur];
            }
            return acc;
          }, {});
          for (const [brandCode, items] of Object.entries(data2D)) {
            handleCreateLayer(items, type);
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
const handleCreateLayer = (data: any, type: number) => {
  if ([1, 2, 3].some(e => e === type)) {
    // TODO: 点位图层根据type + brandCode 拼接成唯一标识，要改成字段指定
    const brandCode = data[0].brandCode;
    if (!brandCode) return;
    const layerID = `layerID${type}${brandCode}`;
    // 创建、收集图层，增加鼠标手势
    if (!layerCollection[layerID]) {
      layerCollection[layerID] = new CreateImgMarkerLayer(
        layerID,
        { 'icon-opacity': 1 },
        '', // 不指定图层统一icon，由点位 Feature 数据自定义icon
        0.5
      );
      map.value.on('mouseenter', [layerID], () => {
        map.value.setCursor('pointer');
      });
      map.value.on('mouseleave', [layerID], () => {
        map.value.setCursor('');
      });
      // 点击打开点位详情弹窗
      map.value.on('click', layerID, (e: any) => {
        pointFeature.value = e.features[0];
        !pointDrawer.value && (pointDrawer.value = true);
      });
    }

    layerCollection[layerID].features = data.map((e: any) => ({
      type: 'Feature',
      properties: {
        id: e.id,
        name: e.name,
        avg: 10,
        icon: `${type}${e.brandCode}`, // 竞品根据品牌显示不同图标
        type: type,
        popupTitle: ['', '关注竞品', '机会项目', '我的门店'][type],
        sourceData: e
      },
      geometry: {
        type: 'Point',
        coordinates: [e.longitude, e.latitude]
      }
    }));
    layerCollection[layerID]?.changeFeatures();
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
    <el-tree
      v-loading="treeLoading"
      ref="filterTreeRef"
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
              :src="`${fileUrl}${data.treeNodeIcon}`"
              style="height: 30px"
            />
            <span>{{ node.label }}</span>
          </div>
        </el-tooltip>
      </template>
    </el-tree>
    <SvDrawer
      v-model="pointDrawer"
      :title="
        ['', '竞品信息', '机会项目', '门店信息'][pointFeature.properties.type]
      "
      :width="450"
    >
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
