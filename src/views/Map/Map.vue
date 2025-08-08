<!-- name:地图主页 -->
<script setup lang="ts">
import {
  filterTreeRef,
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
import { getCusModeInfo } from '@/apis/user';
import { storage } from '@/utils';
import { isIframe } from '@/utils';
import { handleMarkPoint } from '@/views/Map/components/utils/MapDrawPoint';

const { drawPoint, handleCancleDrawPoint, clearAllPoint } = handleMarkPoint();
const _isIframe = isIframe();
const userInfo = basicStore.getUserInfo();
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
const dataAnalysis = ref();
const layerFilter = ref();
const layerMarked = ref();
const searchData = ref();
const plotting = ref();
const plottingVisible = computed(() => {
  return plotting.value ? plotting.value.visible : false;
});
const bookmark = ref();
const bookmarkVisible = computed(() => {
  return bookmark.value ? bookmark.value.visible : false;
});
const thrownPoint = ref();
const dataAnalysisMenu = ref(false);
const toolDisplayMode = ref<string[]>([]);
const tools = reactive([
  searchData,
  layerMarked,
  layerFilter,
  createReport,
  dataAnalysis,
  mapImg,
  measure,
  plotting,
  bookmark,
  thrownPoint,
  changeStyle,
  loactionOrigin
]);
const toolAccordion = (index: number) => {
  tools.forEach((e, i) => {
    if (i !== index) {
      !!e && !!e.value && (e.value.visible = false);
    }
  });
  dataAnalysisMenu.value && (dataAnalysisMenu.value = false);
};
const toolIconAccordion = () => {
  tools.forEach(e => {
    !!e && !!e.value && (e.value.visible = false);
  });
  dataAnalysisMenu.value = !dataAnalysisMenu.value;
};

// 图层单个 feature 数据删除
const handleFeatureDel = (id: number, layerId: number) => {
  try {
    // 更新图层
    const checked = filterTreeRef.value!.getCheckedKeys();
    filterTreeRef.value!.setCheckedKeys([]);
    const ti = setTimeout(() => {
      filterTreeRef.value!.setCheckedKeys(checked);
      clearTimeout(ti);
    }, 80);
    layerInfoDrawer.value && (layerInfoDrawer.value = false);
  } catch (error) {
    console.log(error);
  }
};

if (_isIframe) {
  getCusModeInfo({
    cusNo: userInfo.cusNo,
    modeCode: storage.getSession('embeddedDisplayMode').value
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      toolDisplayMode.value = data ? data.permissionList : data;
      nextTick(() => handleToolPosTopArr());
    }
  });
}

const handleToolDisplay = (modeCode: string, iframeOnly = false) => {
  if (iframeOnly) {
    return _isIframe && toolDisplayMode.value.includes(modeCode);
  } else {
    if (!_isIframe || !toolDisplayMode.value) return true;
    else {
      return toolDisplayMode.value.includes(modeCode);
    }
  }
};
const toolPosTopArr = ref<number[]>([]);
const handleToolPosTopArr = () => {
  let startTop = 15;
  toolPosTopArr.value = tools.map(e => {
    if (e.value) {
      startTop += 45;
      return startTop;
    } else {
      return -200;
    }
  });
};
onMounted(() => {
  handleToolPosTopArr();
});

const handleThrownPoint = () => {
  handleCancleDrawPoint();
  clearAllPoint();
  drawPoint(false);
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
    <tool-loaction-origin
      ref="loactionOrigin"
      @toolAccordion="toolAccordion(11)"
    />
    <!-- 切换底图 -->
    <tool-change-style ref="changeStyle" @toolAccordion="toolAccordion(10)" />
    <!-- 搜索 -->
    <toolBox
      v-if="handleToolDisplay('466001')"
      ref="searchData"
      tooltip="搜索"
      title="搜索"
      :click-away="false"
      svg="#search"
      :top="toolPosTopArr[0]"
      striangle="left-top"
      width="360px"
      @toolAccordion="toolAccordion(0)"
    >
      <tool-filter />
    </toolBox>
    <!-- 图例标注 -->
    <toolBox
      v-if="handleToolDisplay('466002')"
      ref="layerMarked"
      tooltip="图层标注"
      title="图层标注"
      :click-away="false"
      svg="#biaozhu"
      :show-header="true"
      :top="toolPosTopArr[1]"
      striangle="left-top"
      width="320px"
      @toolAccordion="toolAccordion(1)"
    >
      <template #default="{ onClose }">
        <tool-marker @close="onClose" />
      </template>
    </toolBox>
    <!-- 图例筛选 -->
    <toolBox
      v-if="handleToolDisplay('466003')"
      ref="layerFilter"
      tooltip="图层筛选"
      title="图层筛选"
      :click-away="false"
      svg="#mindmap-list"
      :top="toolPosTopArr[2]"
      striangle="left-top"
      @toolAccordion="toolAccordion(2)"
    >
      <tool-layer-filter />
    </toolBox>
    <!-- 评估报告 -->
    <toolBox
      v-if="handleToolDisplay('466004')"
      ref="createReport"
      tooltip="评估"
      title="生成评估报告"
      :click-away="false"
      svg="#chart-pie"
      :top="toolPosTopArr[3]"
      striangle="left-top"
      :show-header="false"
      @toolAccordion="toolAccordion(3)"
    >
      <template #default="{ onClose }">
        <tool-create-report @close="onClose" />
      </template>
    </toolBox>
    <!-- 数据分析 -->
    <toolIcon
      v-if="handleToolDisplay('466005')"
      ref="dataAnalysis"
      tooltip="数据分析"
      svg="#analysis"
      :top="toolPosTopArr[4]"
      striangle="left-top"
      :checked="dataAnalysisMenu"
      @toolClick="toolIconAccordion()"
    >
    </toolIcon>
    <!-- 截图工具 -->
    <toolBox
      v-if="handleToolDisplay('466006')"
      ref="mapImg"
      tooltip="截图"
      title="截图工具"
      :click-away="false"
      svg="#screenshot"
      :top="toolPosTopArr[5]"
      @toolAccordion="toolAccordion(5)"
    >
      <tool-map-img :map="mapContainer" />
    </toolBox>
    <!-- 测量工具 -->
    <toolBox
      v-if="handleToolDisplay('466007')"
      ref="measure"
      tooltip="测量"
      title="测量工具"
      :click-away="false"
      svg="#ruler"
      :show-header="false"
      :top="toolPosTopArr[6]"
      @toolAccordion="toolAccordion(6)"
    >
      <template #default="{ onClose }">
        <tool-measure @close="onClose" />
      </template>
    </toolBox>
    <!-- 标绘工具 -->
    <toolBox
      v-if="handleToolDisplay('466008')"
      ref="plotting"
      tooltip="标绘"
      title="标绘工具"
      :click-away="false"
      svg="#anchor"
      :show-header="false"
      :top="toolPosTopArr[7]"
      width="380px"
      @toolAccordion="toolAccordion(7)"
    >
      <template #default="{ onClose }">
        <tool-plotting v-if="map" :visible="plottingVisible" @close="onClose" />
      </template>
    </toolBox>
    <!-- 书签工具 -->
    <toolBox
      v-if="handleToolDisplay('466009')"
      ref="bookmark"
      tooltip="书签"
      title="标注书签"
      :click-away="false"
      svg="#bookmark"
      :show-header="true"
      :top="toolPosTopArr[8]"
      @toolAccordion="toolAccordion(8)"
    >
      <toolBookmark :visible="bookmarkVisible" />
    </toolBox>
    <!-- 抛出点位信息 -->
    <toolIcon
      v-if="handleToolDisplay('466010', true)"
      ref="thrownPoint"
      tooltip="标定点位"
      svg="#local-6l5af795"
      :top="toolPosTopArr[9]"
      striangle="left-top"
      @toolClick="handleThrownPoint"
    >
    </toolIcon>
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
