<script setup lang="ts">
import SvDrawer from '@comps/PublicGlobal/SvDrawer.vue';
import CreateLayerFeaturesItem from '@/views/Map/components/CreateLayerFeaturesItem.vue';

const activeName = ref<'Isochronous' | 'bufferArea' | 'custom'>('Isochronous');

/**
 * 等时圈相关
 */
import {
  calculateIsochronousData,
  clearIsochronousLayer,
  changeIsochronousType,
  isochronousTime,
  isochronousType,
  isochronousMin,
  isochronousMax,
  isochronousMarks,
  isochronousOption,
  isochronousFeature,
  isochronousDrawer,
  isochronousFillLayer,
  isochronousDeleteMarkers
} from '@/views/Map/components/ToolCreareReport/IsochronousLayer';

const isochronousBtnChange = (val: 'reset' | 'draw' | '') => {
  if (val === 'draw') {
    calculateIsochronousData();
  } else if (val === 'reset') {
    clearIsochronousLayer();
  }
};

/**
 * 缓冲区相关
 */
import {
  bufferAreaRadius,
  bufferAreaOption,
  bufferAreaMin,
  bufferAreaMax,
  bufferAreaMarks,
  bufferDrawer,
  bufferFeature,
  calculateBufferAreaData,
  clearBufferAreaLayer,
  bufferAreaFillLayer,
  bufferAreaDeleteMarkers
} from '@/views/Map/components/ToolCreareReport/BufferAreaLayer';
const bufferBtnChange = (val: 'reset' | 'draw' | '') => {
  if (val === 'draw') {
    calculateBufferAreaData();
  } else if (val === 'reset') {
    clearBufferAreaLayer();
  }
};

/**
 * 自定义相关
 */
import {
  measureArea,
  customDrawer,
  customFeature,
  clearCustomLayer,
  customOption,
  btnDisabled,
  MAFillLayer,
  MAResTips
} from '@/views/Map/components/ToolCreareReport/CustomLayer';
import {
  CreateFillLayer,
  CreateLineLayer,
  layerCollection,
  layerInfoDrawer,
  layerInfoFeature,
  map,
  MPLayerInfoDrawer,
  ReportLayerInfoDrawer
} from '@/views/Map/utils';
import { calculateCenter } from '@/utils';
const customBtnChange = (val: 'reset' | 'draw' | '') => {
  if (val === 'draw') {
    measureArea();
  } else if (val === 'reset') {
    clearCustomLayer();
  }
};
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
    index = isochronousFillLayer!.features.findIndex(
      (item: any) => item.properties.id === reportFeature.value.properties.id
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
    activeName.value === 'Isochronous' &&
      isochronousDeleteMarkers[index]?._element.click();
    activeName.value === 'bufferArea' &&
      bufferAreaDeleteMarkers[index]?._element.click();
    activeName.value === 'custom' && MAResTips[index]?._element.click();
    const layerId = data.layerId + '';
    // 更新点位图层
    if (!layerCollection[layerId]) {
      // 未创建图层则先行创建
      layerCollection[layerId + 'line'] = new CreateLineLayer(
        layerId + 'line',
        {
          'line-color': data.borderColor || '#ff0000',
          'line-width': data.borderThickness || 1,
          'line-dasharray': [5, data.borderLine === 'line' ? 0 : 5]
        },
        'backgroundLayer'
      );
      layerCollection[layerId] = new CreateFillLayer(
        layerId,
        {
          'fill-color': data.fillColor || '#ff0000'
        },
        'backgroundLayer'
      );
      map.value.on('mouseenter', [layerId], () => {
        map.value.setCursor('pointer');
      });
      map.value.on('mouseleave', [layerId], () => {
        map.value.setCursor('');
      });
      // 点击打开点位详情弹窗
      map.value.on('click', layerId, (e: any) => {
        const centerPoint = calculateCenter(
          e.features[0].geometry.coordinates[0]
        ) as any;
        layerInfoFeature.value = e.features[0];
        layerInfoFeature.value.properties.centerPoint = centerPoint;
        !layerInfoDrawer.value && (layerInfoDrawer.value = true);
        MPLayerInfoDrawer.value = false; // 关闭标记，图层信息录入抽屉
        ReportLayerInfoDrawer.value = false; // 关闭区域报告，点位信息录入抽屉
      });
    }
    layerCollection[layerId].features.push({
      type: 'Feature',
      properties: {
        id: data.id,
        layerId,
        avg: 10,
        // icon: layerId, // 由图层id注册的图片
        layerType: data.layerType,
        sourceData: data
      },
      geometry: {
        type: 'Polygon',
        coordinates: data.location ? JSON.parse(data.location) : []
      }
    });
    layerCollection[layerId + 'line'].features.push({
      type: 'Feature',
      properties: {
        id: data.id,
        layerId,
        avg: 10,
        // icon: layerId, // 由图层id注册的图片
        layerType: data.layerType,
        sourceData: data
      },
      geometry: {
        type: 'Polygon',
        coordinates: data.location ? JSON.parse(data.location) : []
      }
    });
    layerCollection[layerId]?.changeFeatures();
    layerCollection[layerId + 'line']?.changeFeatures();
  }
};
</script>
<script lang="ts">
export default {
  name: 'ToolCreateReport'
};
</script>

<template>
  <el-tabs
    v-model="activeName"
    tab-position="left"
    class="report-tabs"
    style="height: 215px; padding-bottom: 8px"
  >
    <el-tab-pane label="等时圈" name="Isochronous">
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
        style="width: 145px"
        :step="1"
        size="small"
        :min="isochronousMin"
        :max="isochronousMax"
        :marks="isochronousMarks"
        class="mg-l-15"
      />
      <!-- 操作 -->
      <div class="option-btn">
        <el-radio-group
          v-model="isochronousOption"
          @change="isochronousBtnChange"
        >
          <el-radio-button label="reset">清除</el-radio-button>
          <el-radio-button label="draw">选取</el-radio-button>
        </el-radio-group>
      </div>
    </el-tab-pane>
    <el-tab-pane label="缓冲区" name="bufferArea">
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
        style="width: 145px"
        :step="10"
        size="small"
        :min="bufferAreaMin"
        :max="bufferAreaMax"
        :marks="bufferAreaMarks"
        class="mg-l-15"
      />
      <!-- 操作 -->
      <div class="option-btn">
        <el-radio-group v-model="bufferAreaOption" @change="bufferBtnChange">
          <el-radio-button label="reset">清除</el-radio-button>
          <el-radio-button label="draw">选取</el-radio-button>
        </el-radio-group>
      </div>
    </el-tab-pane>
    <el-tab-pane label="自定义" name="custom">
      <!-- 操作 -->
      <div class="option-btn">
        <el-radio-group
          v-model="customOption"
          :disabled="btnDisabled"
          @change="customBtnChange"
        >
          <el-radio-button label="reset">清空</el-radio-button>
          <el-radio-button label="draw">选取</el-radio-button>
        </el-radio-group>
      </div>
    </el-tab-pane>
  </el-tabs>
  <SvDrawer v-model="ReportLayerInfoDrawer">
    <CreateLayerFeaturesItem
      :feature="reportFeature"
      :layer-id="0"
      @submit-success="handleMarkerSuccess"
    />
  </SvDrawer>
</template>

<style scoped lang="scss">
.report-tabs {
  &:deep(.el-tabs--left),
  &:deep(.el-tabs__content),
  &:deep(.el-tabs__header) {
    height: 100%;
  }

  &:deep(.el-tabs__item) {
    padding-left: 10px;
    padding-right: 18px;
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

.option-btn {
  @include box-size(100%, 35px);
  @include flex(row, center, center);
  padding-right: 15px;
  position: absolute;
  bottom: 0px;
}
</style>
