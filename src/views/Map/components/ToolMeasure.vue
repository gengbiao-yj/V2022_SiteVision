<!-- 组件：测量 -->
<script setup lang="ts">
import { map } from '@/views/Map/utils';
import { handleMarkLine } from '@/views/Map/components/utils/MapDrawLine';
import { handleMarkPolygon } from '@/views/Map/components/utils/MapDrawPolygon';
import { handleMarkCycle } from '@/views/Map/components/utils/MapDrawCycle';
import { handleMarkPoint } from '@/views/Map/components/utils/MapDrawPoint';
import { handleMarkDirections } from '@/views/Map/components/utils/MapDrawDirections';

const emit = defineEmits(['close']);
const measure = ref<'0' | '1' | '2' | '3' | '4'>('0'); // 测量工具类别：1- 测距离 2- 测面积 3- 测量圆圈面积
const measureClass = ref<'0' | '1' | '2' | '3' | '4' | ''>(''); // 测量工具类别：1- 测距离 2- 测面积 3- 测量圆圈面积

const { drawPoint, handleCancleDrawPoint, clearAllPoint } = handleMarkPoint();
const { drawLine, handleCancelDrawLine, clearAllLine } = handleMarkLine();
const { drawPolygon, handleCancelDrawPolygon, clearAllPolygon } =
  handleMarkPolygon();
const { drawCycle, handleCancelDrawCycle, clearAllCycle } = handleMarkCycle();
const {
  drawDirections,
  handleCancelDrawDirections,
  clearAllDirections,
  directionsType
} = handleMarkDirections();

/**
 * 选择测量工具
 */
const selectMeasure = () => {
  handleCancleDrawPoint();
  handleCancelDrawLine();
  handleCancelDrawPolygon();
  handleCancelDrawCycle();
  handleCancelDrawDirections();
  map.value.setCursor('crosshair');
  if (measure.value === '0') {
    drawPoint(false);
  } else if (measure.value === '1') {
    drawLine('MLLine', 'MLPoint'); // measure line ML
  } else if (measure.value === '2') {
    drawPolygon('MABorderLine', 'MAPoint', 'MAFill'); // measure area MA
  } else if (measure.value === '3') {
    drawCycle('MCABorderLine', 'MCARadiusLine', 'MCAPoint', 'MCAFill'); // measure cycle area MCA
  } else if (measure.value === '4') {
    drawDirections('MCDirectionsLine', 'MCDirectionsCycle', false);
  }
};
const handleClickTool = (index: '0' | '1' | '2' | '3' | '4') => {
  measure.value = index;
  measureClass.value = index;
  selectMeasure();
  map.value.once('click', () => {
    measureClass.value = '';
  });
};

// 全部清除
const clearAll = () => {
  clearAllPoint();
  clearAllLine();
  clearAllPolygon();
  clearAllCycle();
  clearAllDirections();
};
</script>
<script lang="ts">
export default {
  name: 'ToolMeasure'
};
</script>

<template>
  <!-- 标签筛选 -->
  <div v-show="measure === '4'" class="setting-container">
    <div class="option-row">
      <span class="mg-t-5">测量轨迹类型</span>
      <div>
        <el-button-group class="mg-l-10" size="small">
          <el-button
            :type="directionsType === '455001' ? 'primary' : ''"
            @click="directionsType = '455001'"
            >步行</el-button
          >
          <el-button
            :type="directionsType === '455002' ? 'primary' : ''"
            @click="directionsType = '455002'"
            >骑行</el-button
          >
          <el-button
            :type="directionsType === '455003' ? 'primary' : ''"
            @click="directionsType = '455003'"
            >驾驶</el-button
          >
        </el-button-group>
      </div>
    </div>
  </div>
  <div class="measure-container">
    <!-- 坐标提取 -->
    <el-tooltip
      effect="dark"
      :content="$t('map.measurePoint')"
      placement="top-start"
    >
      <div
        class="measure-item"
        :class="{ 'measure-item__selected': measureClass === '0' }"
        @click="handleClickTool('0')"
      >
        <svg class="icon svg-18" aria-hidden="true">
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
      <div
        class="measure-item"
        :class="{ 'measure-item__selected': measureClass === '1' }"
        @click="handleClickTool('1')"
      >
        <svg class="icon svg-18" aria-hidden="true">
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
      <div
        class="measure-item"
        :class="{ 'measure-item__selected': measureClass === '2' }"
        @click="handleClickTool('2')"
      >
        <svg class="icon svg-18" aria-hidden="true">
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
      <div
        class="measure-item"
        :class="{ 'measure-item__selected': measureClass === '3' }"
        @click="handleClickTool('3')"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#dengshiquanfenxi"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 测量路径距离 -->
    <el-tooltip
      effect="dark"
      :content="$t('map.measureDirections')"
      placement="top-start"
    >
      <div
        class="measure-item"
        :class="{ 'measure-item__selected': measureClass === '4' }"
        @click="handleClickTool('4')"
      >
        <svg class="icon svg-20" aria-hidden="true">
          <use href="#guijixianlulujing"></use>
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
.measure-container {
  @include flex(row, flex-start, center);

  .measure-item {
    @include box-size(34px, 30px);
    @include flex(row, center, center);
    cursor: pointer;
    padding: 0 4px;
    position: relative;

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

.setting-container {
  border-bottom: 1px solid #d3d3d3;
  margin: 0 -10px;
  padding: 0 10px;
  min-height: 140px;

  // 属性设置行
  .option-row {
    margin: 10px 0;
    display: flex;
    flex-direction: row;
    align-items: flex-start;

    > span {
      font-size: 13px;
      color: #333;
      width: 80px;
    }

    > div {
      width: calc(100% - 80px);
    }
  }
}
</style>
