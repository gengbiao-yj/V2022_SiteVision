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

const { drawPoint, clearAllPoint } = handleMarkPoint();
const { drawLine, clearAllLine } = handleMarkLine();
const { drawPolygon, clearAllPolygon } = handleMarkPolygon();
const { drawCycle, clearAllCycle } = handleMarkCycle();
const { drawDirections, clearAllDirections, directionsType } =
  handleMarkDirections();

/**
 * 选择测量工具
 */
const selectMeasure = () => {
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
    drawDirections('MCDirections');
  }
};
const handleClickTool = (index: '0' | '1' | '2' | '3' | '4') => {
  measure.value = index;
  selectMeasure();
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
      <div class="measure-item" @click="handleClickTool('0')">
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
      <div class="measure-item" @click="handleClickTool('1')">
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
      <div class="measure-item" @click="handleClickTool('2')">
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
      <div class="measure-item" @click="handleClickTool('3')">
        <svg class="icon svg-18" aria-hidden="true">
          <use href="#dengshiquanfenxi"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 测量导航距离 -->
    <el-tooltip
      effect="dark"
      :content="$t('map.measureDirections')"
      placement="top-start"
    >
      <div class="measure-item" @click="handleClickTool('4')">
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
