<!-- 组件：标绘 -->
<script setup lang="ts">
import { map } from '@/views/Map/utils';
import { handleMarkLine } from '@/views/Map/components/utils/MapDrawLine';
import { handleMarkPolygon } from '@/views/Map/components/utils/MapDrawPolygon';
import { handleMarkCycle } from '@/views/Map/components/utils/MapDrawCycle';
import { handleMarkPoint } from '@/views/Map/components/utils/MapDrawPoint';
import { handleMarkIsochronous } from '@/views/Map/components/utils/MapDrawIsochronous';
import { handleMarkText } from '@/views/Map/components/utils/MapDrawText';
import { dataTypeByTypeID, getUserPlot, getUserPlotTags } from '@/apis/user';
import { basicStore } from '@/pinia';
import EditPoint from '@/views/Map/components/ToolPlotting/EditPoint.vue';
import EditText from '@/views/Map/components/ToolPlotting/EditText.vue';
import EditLine from '@/views/Map/components/ToolPlotting/EditLine.vue';

const emit = defineEmits(['close']);
const userInfo = basicStore.getUserInfo();
type MeasureType =
  | '456001'
  | '456002'
  | '456003'
  | '456004'
  | '456005'
  | '456006'
  | '456010';
const measure = ref<MeasureType>(); // 测量工具类别：0- 标绘点 1- 标绘线段 2- 标绘多边形 3- 标绘圆圈 4- 标绘文本 5- 标绘等时圈 10- 标签筛选
const disabled = ref(false);
// 获取标绘类型字典
const plotTypeDict = ref<any>([]);
dataTypeByTypeID({
  typeID: 456
}).then((res: any) => {
  const { code, data } = res;
  if (code === 200) {
    plotTypeDict.value = data;
  }
});
// 获取标绘标签
const plotTagList = ref<any>([]);
getUserPlotTags({
  userId: userInfo.userId
}).then(res => {
  const { code, data } = res;
  if (code === 200) {
    plotTagList.value = data;
  }
});

const {
  drawPoint,
  clearAllPoint,
  currentEditPoint,
  handlePointPopupClose,
  handlePointClick,
  handleDrawPoint
} = handleMarkPoint();
const { drawLine, clearAllLine, fixLine, lineTooltips, drawLineByCoordinates } =
  handleMarkLine();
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
const {
  drawText,
  clearAllText,
  currentEditText,
  handleTextPopupClose,
  handleTextClick,
  handleDrawText
} = handleMarkText();

provide('plotTagList', plotTagList);
provide('currentEditPoint', currentEditPoint);
provide('currentEditText', currentEditText);
provide('lineLayer', fixLine);
provide('lineTooltips', lineTooltips);
provide('measure', measure);

// 选择测量工具
const selectMeasure = () => {
  map.value.setCursor('crosshair');
  if (measure.value === '456001') {
    drawPoint(true);
  } else if (measure.value === '456002') {
    drawLine('PLLine', 'PLPoint', true); // plotting line PL
  } else if (measure.value === '456003') {
    drawPolygon('PPBorderLine', 'PPPoint', 'PPFill'); // plotting polygon PP
  } else if (measure.value === '456004') {
    drawCycle('PCBorderLine', 'PCRadiusLine', 'PCPoint', 'PCFill'); // plotting circle PC
  } else if (measure.value === '456005') {
    drawText(true);
  } else if (measure.value === '456006') {
    drawIsochronous(
      'isochronousPlottingFillLayer',
      'isochronousPlottingBorderLineLayer',
      'isochronousPlottingMarkerLayer'
    );
  }
};
const handleClickTool = (index: MeasureType) => {
  if (disabled.value) return;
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
  clearAllText();
};

// 标绘功能开关
const handlePlottingSwitch = () => {
  disabled.value = !disabled.value;
  measure.value = '';
};

/**
 * 标绘标签筛选
 */
const plotTagCheckList = ref([]);
const handleCheckedPlotTagChange = () => {
  clearAllPoint();
  clearAllText();
  clearAllLine();
  plotTagCheckList.value.length &&
    getUserPlot({
      userId: userInfo.userId,
      plotTagId: plotTagCheckList.value.join(',')
    }).then(res => {
      const { code, data } = res;
      if (code === 200) {
        data.forEach((e: any) => {
          e.styleJson = JSON.parse(e.styleJson);
          // 画点
          e.plotType === '456001' &&
            handleDrawPoint(
              { lngLat: { lng: e.longtitude, lat: e.latitude } } as any,
              e,
              true
            );
          // 划线
          if (e.plotType === '456002') {
            e.location = JSON.parse(e.location);
            // 去除所有斜杠
            e.color = e.styleJson.color;
            e.width = e.styleJson.width;
            e.dasharray = e.styleJson.dasharray;
            drawLineByCoordinates('PLLine', 'PLPoint', true, e.location, e);
          }

          // 画文本
          e.plotType === '456005' &&
            handleDrawText(
              { lngLat: { lng: e.longtitude, lat: e.latitude } } as any,
              e,
              true
            );
        });
      }
    });
};
</script>
<script lang="ts">
export default {
  name: 'ToolPlotting'
};
</script>

<template>
  <!-- 点 -->
  <EditPoint
    v-show="measure === '456001'"
    :user-id="userInfo.userId"
    :handle-popup-close="handlePointPopupClose"
    :handle-point-click="handlePointClick"
    :plot-tag-list="plotTagList"
  />
  <!-- 线 -->
  <EditLine
    v-show="measure === '456002'"
    :user-id="userInfo.userId"
    line-layer-key="PLLine"
  />
  <!-- 文本 -->
  <EditText
    v-show="measure === '456005'"
    :user-id="userInfo.userId"
    :handle-popup-close="handleTextPopupClose"
    :handle-text-click="handleTextClick"
  />
  <!-- 等时圈 -->
  <div v-show="measure === '456006'" class="setting-container">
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
  <!-- 标签筛选 -->
  <div v-show="measure === '456010'" class="setting-container">
    <h4 class="mg-t-10">选择显示的标签</h4>
    <el-checkbox-group
      v-model="plotTagCheckList"
      @change="handleCheckedPlotTagChange"
    >
      <el-checkbox v-for="(e, i) in plotTagList" :key="i" :label="e.id">{{
        e.name
      }}</el-checkbox>
    </el-checkbox-group>
  </div>
  <!-- 工具栏 -->
  <div class="measure-container">
    <!-- 标绘工具-->
    <el-tooltip
      v-for="(e, i) in plotTypeDict"
      :key="i"
      effect="dark"
      :content="e.type_Name"
      placement="top-start"
    >
      <div
        class="measure-item"
        :class="{
          selected: measure === e.dict_Code && !disabled,
          'not-allowed': disabled
        }"
        @click="handleClickTool(e.dict_Code)"
      >
        <svg class="icon svg-18" aria-hidden="true">
          <use :href="e.logo"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 打开关闭标绘 -->
    <el-tooltip effect="dark" content="标绘开关" placement="top-start">
      <div class="measure-item" @click="handlePlottingSwitch">
        <svg v-show="!disabled" class="icon svg-18" aria-hidden="true">
          <use href="#preview-open"></use>
        </svg>
        <svg v-show="disabled" class="icon svg-18" aria-hidden="true">
          <use href="#preview-close-one"></use>
        </svg>
      </div>
    </el-tooltip>
    <!-- 筛选 -->
    <el-tooltip effect="dark" content="筛选" placement="top-start">
      <div
        class="measure-item"
        :class="{ 'not-allowed': disabled }"
        @click="measure = '456010'"
      >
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
      <div
        class="measure-item"
        :class="{ 'not-allowed': disabled }"
        @click="clearAll"
      >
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
      <div
        class="measure-item mg-l-a"
        style="background-color: unset"
        @click="emit('close')"
      >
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
    @include box-size(34px, 30px);
    @include flex(row, center, center);
    padding: 0 4px;
    cursor: pointer;
    position: relative;

    &:hover {
      background-color: #dedede;
    }

    &:last-child {
      margin-right: 0;
      justify-content: flex-end;
    }

    &.selected {
      background-color: #dedede;
    }

    &.not-allowed {
      cursor: not-allowed !important;
    }

    &.not-allowed:hover {
      background-color: unset !important;
    }

    &.not-allowed::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(231, 231, 231, 0.4);
    }
  }
}

// 设置栏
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
