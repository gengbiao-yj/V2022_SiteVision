<!-- 组件：测量线段、面积 -->
<script setup lang="ts">
import { map } from '@/views/Map/utils';
import { measureLine } from '@/views/Map/components/ToolMeasure/MeasureLine';
import { measureArea } from '@/views/Map/components/ToolMeasure/MeasureArea';

const emit = defineEmits(['close']);
const measure = ref<'1' | '2' | '3'>('3'); // 测量工具类别：1- 测距离 2- 测面积 3- 初始状态

/**
 * 选择测量工具
 */
const selectMeasure = () => {
  map.value.setCursor('crosshair');
  if (measure.value === '1') {
    measureLine();
  } else if (measure.value === '2') {
    measureArea();
  }
};
const handleClickTool = (index: number) => {
  measure.value = index;
  selectMeasure();
};
</script>
<script lang="ts">
export default {
  name: 'ToolMeasure'
};
</script>

<template>
  <div class="measure-container">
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
    margin: 0 8px;
    cursor: pointer;

    &:hover {
      background-color: #dedede;
    }
  }
}
</style>
