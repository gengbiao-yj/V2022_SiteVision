<!-- 组件：测量线段、面积 -->
<script setup lang="ts">
import { map } from '@/views/Map/utils';
import {
  measureLine,
  clearAllML
} from '@/views/Map/components/ToolMeasure/MeasureLine';
import {
  measureArea,
  clearAllMA
} from '@/views/Map/components/ToolMeasure/MeasureArea';
import {
  measureCycleArea,
  clearAllMC
} from '@/views/Map/components/ToolMeasure/MeasureCycleArea';
import {
  measurePoint,
  clearAllMP
} from '@/views/Map/components/ToolMeasure/MeasurePoint';

const emit = defineEmits(['close']);
const measure = ref<'0' | '1' | '2' | '3'>('0'); // 测量工具类别：1- 测距离 2- 测面积 3- 初始状态

/**
 * 选择测量工具
 */
const selectMeasure = () => {
  map.value.setCursor('crosshair');
  if (measure.value === '0') {
    measurePoint();
  } else if (measure.value === '1') {
    measureLine();
  } else if (measure.value === '2') {
    measureArea();
  } else if (measure.value === '3') {
    measureCycleArea();
  }
};
const handleClickTool = (index: '0' | '1' | '2' | '3') => {
  measure.value = index;
  selectMeasure();
};

// 全部清除
const clearAll = () => {
  clearAllMP();
  clearAllML();
  clearAllMA();
  clearAllMC();
};
</script>
<script lang="ts">
export default {
  name: 'ToolMeasure'
};
</script>

<template>
  <div class="measure-container">
    <!-- 测量点位 -->
    <el-tooltip
      effect="dark"
      :content="$t('map.measurePoint')"
      placement="top-start"
    >
      <div class="measure-item" @click="handleClickTool('0')">
        <svg class="icon svg-20" aria-hidden="true">
          <use href="#local-6l5af795"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 测量距离 -->
    <el-tooltip
      effect="dark"
      :content="$t('map.measureDistance')"
      placement="top-start"
    >
      <div class="measure-item" @click="handleClickTool('1')">
        <svg class="icon svg-20" aria-hidden="true">
          <use href="#xianduan"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 测量不规则多边形面积 -->
    <el-tooltip
      effect="dark"
      :content="$t('map.measureArea')"
      placement="top-start"
    >
      <div class="measure-item" @click="handleClickTool('2')">
        <svg class="icon svg-20" aria-hidden="true">
          <use href="#huaduobianxing"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 测量圆圈面积、半径 -->
    <el-tooltip
      effect="dark"
      :content="$t('map.measureCircle')"
      placement="top-start"
    >
      <div class="measure-item" @click="handleClickTool('3')">
        <svg class="icon svg-20" aria-hidden="true">
          <use href="#dengshiquanfenxi"></use>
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
        <svg class="icon svg-20" aria-hidden="true">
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
        <svg class="icon svg-20" aria-hidden="true">
          <use href="#close-one-gddcimmp"></use>
        </svg>
      </div>
    </el-tooltip>
  </div>
</template>

<style scoped lang="scss">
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
  }
}
</style>
