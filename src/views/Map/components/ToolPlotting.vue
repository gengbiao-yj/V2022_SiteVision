<!-- 组件：标绘 -->
<script setup lang="ts">
import { map } from '@/views/Map/utils';
import { handleMarkLine } from '@/views/Map/components/utils/MapDrawLine';
import { handleMarkPolygon } from '@/views/Map/components/utils/MapDrawPolygon';
import { handleMarkCycle } from '@/views/Map/components/utils/MapDrawCycle';
import { handleMarkPoint } from '@/views/Map/components/utils/MapDrawPoint';
import { handleMarkIsochronous } from '@/views/Map/components/utils/MapDrawIsochronous';

const emit = defineEmits(['close']);
type MeasureType = 0 | 1 | 2 | 3 | 4 | 5;
const measure = ref<MeasureType>(0); // 测量工具类别：0- 标绘点 1- 标绘线段 2- 标绘多边形 3- 标绘圆圈 4- 标绘等时圈 5- 标绘文本

const { drawPoint, clearAllPoint } = handleMarkPoint();
const { drawLine, clearAllLine } = handleMarkLine();
const { drawPolygon, clearAllPolygon } = handleMarkPolygon();
const { drawCycle, clearAllCycle } = handleMarkCycle();
const {
  changeIsochronousType,
  clearAllIsochronous,
  drawIsochronous,
  isochronousMarks,
  isochronousMax,
  isochronousMin,
  isochronousTime,
  isochronousType
} = handleMarkIsochronous();

/**
 * 选择测量工具
 */
const selectMeasure = () => {
  map.value.setCursor('crosshair');
  if (measure.value === 0) {
    drawPoint();
  } else if (measure.value === 1) {
    drawLine('PLLine', 'PLPoint'); // plotting line PL
  } else if (measure.value === 2) {
    drawPolygon('PPBorderLine', 'PPPoint', 'PPFill'); // plotting polygon PP
  } else if (measure.value === 3) {
    drawCycle('PCBorderLine', 'PCRadiusLine', 'PCPoint', 'PCFill'); // plotting circle PC
  } else if (measure.value === 4) {
    drawIsochronous(
      'isochronousPlottingFillLayer',
      'isochronousPlottingBorderLineLayer',
      'isochronousPlottingMarkerLayer'
    );
  }
};
const handleClickTool = (index: MeasureType) => {
  measure.value = index;
  selectMeasure();
};

// 全部清除
const clearAll = () => {
  clearAllPoint();
  clearAllLine();
  clearAllPolygon();
  clearAllCycle();
  clearAllIsochronous();
};
</script>
<script lang="ts">
export default {
  name: 'ToolPlotting'
};
</script>

<template>
  <!-- 等时圈 -->
  <div v-show="measure === 4" class="setting-container">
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
  <!-- 工具栏 -->
  <div class="measure-container">
    <!-- 标绘点位 -->
    <el-tooltip effect="dark" content="点位" placement="top-start">
      <div
        class="measure-item"
        :class="{ selected: selected === 0 }"
        @click="handleClickTool(0)"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#local-6l5af795"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 标绘线段 -->
    <el-tooltip effect="dark" content="线段" placement="top-start">
      <div
        class="measure-item"
        :class="{ selected: selected === 1 }"
        @click="handleClickTool(1)"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#xianduan"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 标绘多边形 -->
    <el-tooltip effect="dark" content="多边形" placement="top-start">
      <div
        class="measure-item"
        :class="{ selected: selected === 2 }"
        @click="handleClickTool(2)"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#huaduobianxing"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 标绘圆 -->
    <el-tooltip effect="dark" content="圆圈" placement="top-start">
      <div
        class="measure-item"
        :class="{ selected: selected === 3 }"
        @click="handleClickTool(3)"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#dengshiquanfenxi"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 标绘等时圈 -->
    <el-tooltip effect="dark" content="等时圈" placement="top-start">
      <div
        class="measure-item"
        :class="{ selected: selected === 4 }"
        @click="handleClickTool(4)"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#kaishidengshijianpaizhao"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 标绘文本 -->
    <el-tooltip effect="dark" content="文本" placement="top-start">
      <div
        class="measure-item"
        :class="{ selected: selected === 5 }"
        @click="handleClickTool(5)"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#font-size"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 打开关闭标绘 -->
    <el-tooltip effect="dark" content="标绘开关" placement="top-start">
      <div class="measure-item">
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#preview-open"></use>
        </svg>
      </div>
      <div v-show="false" class="measure-item">
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#preview-close-one"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 筛选 -->
    <el-tooltip effect="dark" content="筛选" placement="top-start">
      <div class="measure-item">
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#filter-glnh7cfe"></use>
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
    <el-tooltip
      effect="dark"
      :content="$t('map.closeMeasure')"
      placement="top-start"
    >
      <div class="measure-item mg-l-a" @click="emit('close')">
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#close-one-gddcimmp"></use>
        </svg>
      </div>
    </el-tooltip>
  </div>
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

// 工具栏
.measure-container {
  @include flex(row, flex-start, center);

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

    &.selected {
      background-color: #dedede;
    }
  }
}

// 设置栏
.setting-container {
  border-bottom: 1px solid #d3d3d3;
  margin: 0 -10px;
  padding: 0 10px;
  min-height: 140px;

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
}
</style>
