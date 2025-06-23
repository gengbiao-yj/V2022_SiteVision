<!-- name:地图主页 -->
<script setup lang="ts">
import {
  filterTreeRef,
  getNode,
  layerInfoDrawer,
  layerInfoFeature,
  UseInitMap
} from './utils';
import { busOn } from '@/utils/hooks';
import toolNav from '@/views/Map/components/ToolNav.vue';
import toolBox from '@/views/Map/components/ToolBox.vue';
import ToolIcon from '@/views/Map/components/ToolIcon.vue';
import toolLoactionOrigin from '@/views/Map/components/ToolLoactionOrigin.vue';
import toolChangeStyle from '@/views/Map/components/ToolChangeStyle.vue';
import toolMeasure from '@/views/Map/components/ToolMeasure.vue';
import toolMapImg from '@/views/Map/components/ToolMapImg.vue';
import toolCreateReport from '@/views/Map/components/ToolCreateReport.vue';
import toolLayerFilter from '@/views/Map/components/ToolLayerFilter.vue';
import toolMarker from '@/views/Map/components/ToolMarker.vue';
import toolFilter from '@/views/Map/components/ToolFilter.vue';
import toolBookmark from '@/views/Map/components/ToolBookmark.vue';
import toolPlotting from '@/views/Map/components/ToolPlotting.vue';
import { basicStore } from '@/pinia';
import SvDrawer from '@comps/PublicGlobal/SvDrawer.vue';
import LayerFeaturesItemInfo from '@/views/Map/components/LayerFeaturesItemInfo.vue';
import DataAnalysisMenu from '@/views/Map/DataAnalysis/index.vue';

const systemSettings = ref(basicStore.systemParams);
const { map, mapContainer } = UseInitMap();
// const router = useRouter();
/*  菜单折叠展开，变更地图尺寸
------------------------------------------------ */
busOn('menuCollapse', (param: boolean) => {
  // 容器宽度变化结束后再 resize 变更地图尺寸
  let ti = setTimeout(() => {
    map.value.resize();
    clearTimeout(ti);
  }, 300);
});
/*  侧边工具栏展示隐藏手风琴效果
------------------------------------------------ */
const loactionOrigin = ref();
const changeStyle = ref();
const measure = ref();
const mapImg = ref();
const createReport = ref();
const layerFilter = ref();
const layerMarked = ref();
const searchData = ref();
const plotting = ref({
  visible: false
});
const bookmark = ref({
  visible: false
});
const dataAnalysisMenu = ref(false);

const toolAccordion = (index: number) => {
  const tools = [
    loactionOrigin,
    changeStyle,
    measure,
    mapImg,
    createReport,
    layerFilter,
    layerMarked,
    searchData,
    bookmark,
    plotting
  ];
  tools.forEach((e, i) => {
    if (i !== index) {
      e.value.visible = false;
    }
  });
};
// 图层单个 feature 数据删除
const handleFeatureDel = (id: number, layerId: number) => {
  try {
    // 更新图层
    const treeNode = getNode(layerId, filterTreeRef.value?.data);
    filterTreeRef.value!.setChecked(treeNode.id, false, true);
    const ti = setTimeout(() => {
      filterTreeRef.value!.setChecked(treeNode.id, true, true);
      clearTimeout(ti);
    }, 50);
    layerInfoDrawer.value && (layerInfoDrawer.value = false);
  } catch (error) {
    console.log(error);
  }
};
</script>
<script lang="ts">
export default {
  name: 'MainMap'
};
</script>

<template>
  <div
    class="map-root"
    :style="{
      '--scale-offset-left':
        systemSettings.layoutType === 'EasyMap' ? '10px' : '0px'
    }"
  >
    <div ref="mapContainer" class="map"></div>
    <!-- 地图缩放按钮 -->
    <tool-nav />
    <!-- 定位到当前所在城市 -->
    <tool-loaction-origin ref="loactionOrigin" @toolAccordion="toolAccordion" />
    <!-- 切换地图 -->
    <tool-change-style ref="changeStyle" @toolAccordion="toolAccordion" />
    <!-- 书签 -->
    <toolBox
      ref="bookmark"
      tooltip="书签"
      title="标注书签"
      :click-away="false"
      svg="#bookmark"
      :show-header="true"
      :bottom="210"
      @toolAccordion="toolAccordion(8)"
    >
      <toolBookmark :visible="bookmark.visible" />
    </toolBox>
    <!-- 标绘 -->
    <toolBox
      ref="plotting"
      tooltip="标绘"
      title="标绘工具"
      :click-away="false"
      svg="#anchor"
      :show-header="false"
      :bottom="255"
      width="380px"
      @toolAccordion="toolAccordion(9)"
    >
      <template #default="{ onClose }">
        <tool-plotting
          v-if="map"
          :visible="plotting.visible"
          @close="onClose"
        />
      </template>
    </toolBox>
    <!-- 测量工具 -->
    <toolBox
      ref="measure"
      tooltip="测量"
      title="测量工具"
      :click-away="false"
      svg="#ruler"
      :show-header="false"
      :bottom="300"
      @toolAccordion="toolAccordion(2)"
    >
      <template #default="{ onClose }">
        <tool-measure @close="onClose" />
      </template>
    </toolBox>
    <!-- 截图工具 -->
    <toolBox
      ref="mapImg"
      tooltip="截图"
      title="截图工具"
      :click-away="false"
      svg="#screenshot"
      :bottom="345"
      @toolAccordion="toolAccordion(3)"
    >
      <tool-map-img :map="mapContainer" />
    </toolBox>
    <!-- 评估报告 -->
    <toolBox
      ref="createReport"
      tooltip="评估"
      title="生成评估报告"
      :click-away="false"
      svg="#chart-pie"
      :top="200"
      striangle="left-top"
      :show-header="false"
      @toolAccordion="toolAccordion(4)"
    >
      <template #default="{ onClose }">
        <tool-create-report @close="onClose" />
      </template>
    </toolBox>
    <!-- 数据分析 -->
    <toolIcon
      tooltip="数据分析"
      svg="#analysis"
      :top="245"
      striangle="left-top"
      :checked="dataAnalysisMenu"
      @toolClick="dataAnalysisMenu = !dataAnalysisMenu"
    >
    </toolIcon>
    <!-- 图例筛选 -->
    <toolBox
      ref="layerFilter"
      tooltip="图层筛选"
      title="图层筛选"
      :click-away="false"
      svg="#mindmap-list"
      :top="155"
      striangle="left-top"
      @toolAccordion="toolAccordion(5)"
    >
      <tool-layer-filter />
    </toolBox>
    <!-- 图例标注 -->
    <toolBox
      ref="layerMarked"
      tooltip="图层标注"
      title="图层标注"
      :click-away="false"
      svg="#biaozhu"
      :show-header="true"
      :top="110"
      striangle="left-top"
      width="320px"
      @toolAccordion="toolAccordion(6)"
    >
      <template #default="{ onClose }">
        <tool-marker @close="onClose" />
      </template>
    </toolBox>
    <!-- 搜索 -->
    <toolBox
      ref="searchData"
      tooltip="搜索"
      title="搜索"
      :click-away="false"
      svg="#search"
      :top="65"
      striangle="left-top"
      width="360px"
      @toolAccordion="toolAccordion(7)"
    >
      <tool-filter />
    </toolBox>
    <!-- 图层单个 feature 数据详情 -->
    <SvDrawer v-model="layerInfoDrawer" title="信息详情" :width="450">
      <LayerFeaturesItemInfo
        :feature="layerInfoFeature"
        @del-success="handleFeatureDel"
      />
    </SvDrawer>
    <!-- 数据分析菜单 -->
    <DataAnalysisMenu v-model:show="dataAnalysisMenu" />
  </div>
</template>

<style scoped lang="scss">
.map-root {
  width: 100%;
  height: 100%;
  position: relative;
  //background-color: blue;

  &::v-deep {
    .mapboxgl-ctrl-bottom-left {
      margin-left: var(--scale-offset-left);
    }

    .mapboxgl-popup {
      max-width: 500px !important;
    }

    .mapboxgl-popup-close-button {
      font-size: 25px;
      font-weight: 500;
      color: #666;
      padding: 0 5px;
    }

    // 商圈推荐-区块弹窗信息
    .block-info {
      margin: 0 -10px 0 -10px;
      width: 500px;
      $_border-color: #eeeff3;

      .block-info__header {
        @include flex(row, flex-start, center);
        padding: 2px 20px 8px;
        font-weight: 600;
        font-size: 16px;
        border-bottom: 1px solid $_border-color;
      }

      .block-info__overview {
        @include flex(row, flex-start, center);
        border-bottom: 1px solid $_border-color;
        width: 100%;
        height: 240px;

        .block-info__overview--left {
          @include flex(column, center, center);
          width: 30%;
          height: 100%;
          border-right: 1px solid $_border-color;
          font-size: 15px;

          > span:nth-child(2n) {
            color: #a8a8a8;
            margin: 15px 0;
          }
          > span:nth-child(2n + 1) {
            color: #333;
            font-weight: 600;
            font-size: 18px;
          }
        }
      }

      .block-info__content {
        @include flex(row, flex-start, center);
        flex-wrap: wrap;
        width: 100%;
        max-height: 240px;
        overflow-y: auto;

        .block-info__item {
          @include flex(column, flex-start, center);
          align-content: flex-start;
          width: 33.33%;
          padding: 20px;
          font-size: 15px;

          > span:nth-child(2n) {
            color: #a8a8a8;
          }
        }
      }
    }
  }

  > .map {
    @include box-size(100%, 100%);
  }

  &:deep(.mapboxgl-ctrl-logo) {
    display: none !important;
  }

  &:deep(.measure-line-result) {
    background-color: white;
    border-radius: 2px;
    height: 18px;
    line-height: 18px;
    padding: 0 3px;
    font-size: 12px;
    box-shadow: 0 0 0 1px #ccc;
  }
  &:deep(.pointer-layer-remark) {
    width: 150px;
    background-color: white;
    border-radius: 2px;
    height: 18px;
    line-height: 18px;
    padding: 0 3px;
    font-size: 12px;
    box-shadow: 0 0 0 1px #ccc;
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &:deep(.measure-line-close) {
    @include box-size(auto, 18px);
    @include flex(row, center, center);
    background-color: white;
    border-radius: 4px;
    box-shadow: 0 0 0 1px #ccc;
    cursor: pointer;
    font-size: 12px;
    padding: 0 3px;
  }
  &:deep(.measure-area-close) {
    @include box-size(auto, 18px);
    @include flex(row, center, center);
    background-color: white;
    border-radius: 4px;
    box-shadow: 0 0 0 1px #ccc;
    cursor: pointer;
    font-size: 12px;
    font-weight: 500;
    padding: 2px;
  }
  &:deep(.font-13-500) {
    font-size: 13px !important;
    font-weight: 500 !important;
  }
}
</style>
