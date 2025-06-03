<script setup lang="ts">
import SvDrawer from '@comps/PublicGlobal/SvDrawer.vue';
import CreateReportFeaturesItem from '@/views/Map/components/CreateReportFeaturesItem.vue';

const activeName = ref<'Isochronous' | 'bufferArea' | 'custom' | ''>('');
const activeClass = ref<'Isochronous' | 'bufferArea' | 'custom' | ''>('');
const emit = defineEmits(['close']);
/**
 * 等时圈相关
 */
import { handleMarkIsochronous } from '@/views/Map/components/utils/MapDrawIsochronous';

/**
 * 缓冲区相关
 */
import {
  bufferAreaRadius,
  bufferAreaMin,
  bufferAreaMax,
  bufferAreaMarks,
  bufferDrawer,
  bufferFeature,
  calculateBufferAreaData,
  cancelBufferArea,
  clearBufferAreaLayer,
  bufferAreaFillLayer,
  bufferAreaDeleteMarkers
} from '@/views/Map/components/ToolCreareReport/BufferAreaLayer';

/**
 * 自定义相关
 */
import {
  measureArea,
  cancelMeasureArea,
  customDrawer,
  customFeature,
  clearCustomLayer,
  MAFillLayer,
  MAResTips
} from '@/views/Map/components/ToolCreareReport/CustomLayer';
import {
  filterTreeRef,
  layerInfoDrawer,
  map,
  getNode,
  MPLayerInfoDrawer,
  ReportLayerInfoDrawer
} from '@/views/Map/utils';

const {
  drawIsochronous,
  cancelDrawIsochronous,
  clearAllIsochronous,
  changeIsochronousType,
  isochronousTime,
  isochronousType,
  isochronousMin,
  isochronousMax,
  isochronousMarks,
  isochronousFeature,
  isochronousDrawer,
  isochronousFillLayer,
  isochronousDeleteMarkers
} = handleMarkIsochronous();

/**
 * 查看报告
 */
const reportFeature = ref<any>(); // 被点击商圈的坐标集合
watch(
  [
    () => isochronousDrawer.value,
    () => bufferDrawer.value,
    () => customDrawer.value
  ],
  ([v1, v2, v3]) => {
    ReportLayerInfoDrawer.value = v1 || v2 || v3;
    v1 && (reportFeature.value = isochronousFeature.value);
    v2 && (reportFeature.value = bufferFeature.value);
    v3 && (reportFeature.value = customFeature.value);
    MPLayerInfoDrawer.value = false; // 关闭标记，图层信息录入抽屉
    layerInfoDrawer.value = false; // 关闭点位详情弹窗
  }
);
watch(
  () => ReportLayerInfoDrawer.value,
  val => {
    if (!val) {
      isochronousDrawer.value = false;
      bufferDrawer.value = false;
      customDrawer.value = false;
    }
  }
);

// 图层信息提交成功
const handleMarkerSuccess = (data: any) => {
  data.layerType === 30 && handleMASuccess(data);
};

// 多边形信息提交成功
const handleMASuccess = (data: any) => {
  ReportLayerInfoDrawer.value = false;
  let index;
  if (activeName.value === 'Isochronous') {
    index = isochronousFillLayer.value!.features.findIndex(
      (item: any) => item.id === reportFeature.value.id
    );
  } else if (activeName.value === 'bufferArea') {
    index = bufferAreaFillLayer!.features.findIndex(
      (item: any) => item.properties.id === reportFeature.value.properties.id
    );
  } else if (activeName.value === 'custom') {
    index = MAFillLayer!.features.findIndex(
      (item: any) => item.properties.id === reportFeature.value.properties.id
    );
  }
  if (index >= 0) {
    // 删除标记点
    // eslint-disable-next-line
    activeName.value === 'Isochronous' &&
      isochronousDeleteMarkers.value[index]
        .getElement()
        .querySelector('span')
        ?.click();
    activeName.value === 'bufferArea' &&
      bufferAreaDeleteMarkers[index]
        .getElement()
        .querySelector('span')
        ?.click();
    activeName.value === 'custom' &&
      MAResTips[index].getElement().querySelector('span')?.click();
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

// 处理关闭
const handleClose = () => {
  activeClass.value = '';
  emit('close');
};

// 清除所有
const clearAll = () => {
  clearAllIsochronous();
  clearBufferAreaLayer();
  clearCustomLayer();
};

// 开始标注生成报告
const handleMearsureStart = (
  type: 'Isochronous' | 'bufferArea' | 'custom' | ''
) => {
  activeName.value = type;
  activeClass.value = type;
  cancelMeasureArea();
  cancelBufferArea();
  cancelDrawIsochronous();

  if (type === 'Isochronous') {
    drawIsochronous(
      'isochronousReportFillLayer',
      'isochronousReportBorderLineLayer',
      'isochronousReportMarkerLayer',
      false
    );
  } else if (type === 'bufferArea') {
    calculateBufferAreaData();
  } else if (type === 'custom') {
    measureArea();
  }
  map.value.once('click', () => {
    activeClass.value = '';
  });
};
</script>
<script lang="ts">
export default {
  name: 'ToolCreateReport'
};
</script>

<template>
  <div class="measure-container">
    <!-- 等时圈 -->
    <el-tooltip effect="dark" content="等时圈" placement="top-start">
      <div
        class="measure-item"
        :class="{ 'measure-item__selected': activeClass === 'Isochronous' }"
        @click="handleMearsureStart('Isochronous')"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#kaishidengshijianpaizhao"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 缓冲区 -->
    <el-tooltip effect="dark" content="缓冲区" placement="top-start">
      <div
        class="measure-item"
        :class="{ 'measure-item__selected': activeClass === 'bufferArea' }"
        @click="handleMearsureStart('bufferArea')"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#dengshiquanfenxi"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 自定义 -->
    <el-tooltip effect="dark" content="自定义" placement="top-start">
      <div
        class="measure-item"
        :class="{ 'measure-item__selected': activeClass === 'custom' }"
        @click="handleMearsureStart('custom')"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#huaduobianxing"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 全部清除 -->
    <el-tooltip
      effect="dark"
      :content="$t('map.clearAll')"
      placement="top-start"
    >
      <div class="measure-item" @click="clearAll">
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#clear-filled"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 关闭 -->
    <el-tooltip
      effect="dark"
      :content="$t('map.closeMeasure')"
      placement="top-start"
    >
      <div class="measure-item mg-l-a" @click="handleClose">
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#close-one-gddcimmp"></use>
        </svg>
      </div>
    </el-tooltip>
  </div>
  <!-- 等时圈 -->
  <div
    v-show="'Isochronous' === activeName"
    style="height: 125px; padding-bottom: 8px"
  >
    <!-- 等时圈类型 -->
    <div class="option-row">
      <span class="mg-b-5">等时圈类型</span>
      <el-radio-group
        v-model="isochronousType"
        size="small"
        class="mg-l-10"
        @change="changeIsochronousType"
      >
        <el-radio-button label="455001">步行</el-radio-button>
        <el-radio-button label="455002">骑行</el-radio-button>
        <el-radio-button label="455003">驾车</el-radio-button>
      </el-radio-group>
    </div>
    <!-- 等时圈范围 -->
    <div class="option-row">
      <span>等时圈范围</span>
      <el-input-number
        v-model="isochronousTime"
        :min="isochronousMin"
        :max="isochronousMax"
        size="small"
        class="mg-l-10 mg-t-5"
      />
    </div>
    <el-slider
      v-model="isochronousTime"
      style="width: 218px"
      :step="1"
      size="small"
      :min="isochronousMin"
      :max="isochronousMax"
      :marks="isochronousMarks"
    />
  </div>
  <!-- 缓冲区 -->
  <div
    v-show="'bufferArea' === activeName"
    style="height: 125px; padding-bottom: 8px"
  >
    <!-- 缓冲区半径 -->
    <div class="option-row">
      <span>缓冲区半径</span>
      <el-input-number
        v-model="bufferAreaRadius"
        :min="bufferAreaMin"
        :max="bufferAreaMax"
        size="small"
        class="mg-l-10 mg-t-5"
      />
    </div>
    <el-slider
      v-model="bufferAreaRadius"
      style="width: 218px"
      :step="10"
      size="small"
      :min="bufferAreaMin"
      :max="bufferAreaMax"
      :marks="bufferAreaMarks"
    />
  </div>
  <SvDrawer v-model="ReportLayerInfoDrawer">
    <CreateReportFeaturesItem
      :feature="reportFeature"
      :layer-id="0"
      @submit-success="handleMarkerSuccess"
    />
  </SvDrawer>
</template>

<style scoped lang="scss">
::v-deep {
  .el-input-number__decrease,
  .el-input-number__increase {
    top: 2px !important;
  }
  .el-input-number--small {
    width: 142px !important;
  }

  .el-slider {
    border: 1px solid #dcdfe6;
    padding: 0 10px;
    border-radius: 3px;
  }

  .el-slider__button {
    width: 15px !important;
    height: 15px !important;
  }

  .el-slider__marks {
    > div:nth-child(1) {
      left: 5% !important;
    }

    > div:nth-child(2) {
      left: 95% !important;
    }
  }
}

.measure-container {
  @include flex(row, flex-start, center);
  border-bottom: 1px solid #d3d3d3;
  margin: 0 -10px;
  padding: 0 10px;

  .measure-item {
    @include box-size(30px, 30px);
    @include flex(row, center, center);
    margin-right: 8px;
    cursor: pointer;

    &:not(:last-child):hover {
      background-color: #dedede;
    }

    &:last-child {
      margin-right: 0;
      justify-content: flex-end;
    }
  }

  .measure-item__selected {
    background-color: #dedede;
  }
}

.option-row {
  margin: 10px 0;
  display: flex;
  flex-direction: row;
  align-items: center;

  > span {
    font-size: 13px;
    color: #5e6677;
  }
}
</style>
