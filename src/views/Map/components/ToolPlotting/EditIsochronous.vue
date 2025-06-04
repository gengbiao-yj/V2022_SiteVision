<script setup lang="ts">
import {
  delUserPlot,
  getUserPlotTags,
  saveUserPlot,
  saveUserPlotTags
} from '@/apis/user';
import { handleCreatePopupEditor } from '@/views/Map/components/utils/PopupEditor';
import { App } from 'vue';
import { map } from '@/views/Map/utils';
import mapboxgl, { MapMouseEvent, Popup } from 'mapbox-gl';

const prop = defineProps({
  userId: {
    type: Number,
    required: true
  },
  fillLayerKey: {
    type: String,
    required: true
  }
});

let currentPopup: Popup | null = null;
let editLineIndex = 0;
const plotTagList = inject('plotTagList') as any;
const measure = inject('measure') as any;
const isochronousFillLayer = inject('isochronousFillLayer') as any;
const isochronousLineLayer = inject('isochronousLineLayer') as any;
const isochronousTips = inject('isochronousTips') as any;
const mapClickPoint = inject('mapClickPoint') as any;
const disabled = inject('disabled') as any;
const startDelete = inject('startDelete') as any;

const editIsochronousProp = ref<any>({
  styleJson: {
    lineColor: '#ff0000', // 线段颜色
    fillColor: 'rgba(255,0,0,0.15)', // 填充颜色
    width: 4, // 线段宽度
    dasharray: [], // 线型
    dasharrayLabel: 'solid',
    showArea: true // 显示分段和总距离
  }
});
const popupApp = ref<App | null>(null);
const { PopupEditor } = handleCreatePopupEditor();
const plotTagId = ref('');
const DASH_PATTERNS = [
  { label: '实线', value: [], code: 'solid' },
  { label: '长虚线', value: [5, 3], code: 'dashed' },
  { label: '点状线', value: [1, 2], code: 'dotted' },
  { label: '点划线', value: [5, 3, 1, 3], code: 'dash-dot' }
];

// 更新标签列表
const handleUpdatePlotTagList = () => {
  saveUserPlotTags({
    list: plotTagList.value,
    userId: prop.userId
  }).then(res => {
    const { code } = res;
    if (code === 200) {
      getUserPlotTags({
        userId: prop.userId
      }).then(res => {
        const { code, data } = res;
        if (code === 200) {
          // eslint-disable-next-line vue/no-mutating-props
          plotTagList.value = data;
        }
      });
    }
  });
};

// 删除标绘标签
const handleDeletePlotTag = (index: number) => {
  const id = isochronousFillLayer.value.features[editLineIndex].properties.id;
  if (id) {
    ElMessageBox.confirm('确定要删除该标绘信息吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }).then(() => {
      delUserPlot({
        plotId: id
      }).then(res => {
        if (res.code === 200) {
          isochronousTips.value[editLineIndex]
            .getElement()
            .querySelector('span')
            ?.click();
          ElMessage.success('操作成功');
        }
      });
    });
  }
};

// popup 关闭执行数据保存
const handlePopupSave = () => {
  if (!editIsochronousProp.value.plotType) return;
  editIsochronousProp.value.plotTagId = plotTagId.value;
  const data = JSON.parse(JSON.stringify(editIsochronousProp.value));
  data.styleJson = JSON.stringify(data.styleJson);
  data.location = JSON.stringify(data.location);

  saveUserPlot(data).then((res: any) => {
    if (res.code === 200) {
      ElMessage.success('保存成功');
      !editIsochronousProp.value.id &&
        (editIsochronousProp.value.id = res.data);
      handleLineStyle(); // 把id更新进图层数据里
    }
  });
};
const queryRenderedFeatures = (e: MapMouseEvent) => {
  if (isochronousFillLayer.value.drawing) return;
  const lineFeature = map.value.queryRenderedFeatures(e.point, {
    layers: [prop.fillLayerKey]
  })[0];
  editLineIndex = isochronousFillLayer.value.features.findIndex(
    (feature: any) => feature.id === lineFeature.id
  );
  if (startDelete.value) {
    handleDeletePlotTag(editLineIndex);
    return;
  }
  handleEditIsochronousProp(e);
};

const handleEditIsochronousProp = (e: MapMouseEvent) => {
  !disabled.value && (measure.value = '456006');
  editIsochronousProp.value =
    isochronousFillLayer.value.features[editLineIndex].properties;
  if (!editIsochronousProp.value.plotType) {
    editIsochronousProp.value.plotType = '456006';
    editIsochronousProp.value.userId = prop.userId;
    editIsochronousProp.value.location =
      isochronousFillLayer.value.features[editLineIndex].geometry.coordinates;
    editIsochronousProp.value.plotTagId = '';
    editIsochronousProp.value.plotName = '';
  }
  plotTagId.value = editIsochronousProp.value.plotTagId;
  if (currentPopup) {
    currentPopup.remove(); // 移除上一个弹窗
  }

  popupApp.value?.unmount();
  const container = document.createElement('div');
  popupApp.value = createApp(PopupEditor, {
    plotName: editIsochronousProp.value.plotName,
    plotTagList: plotTagList,
    userId: prop.userId,
    plotTagId: plotTagId,
    disabled: disabled,
    updatePlotName: (newName: string) => {
      editIsochronousProp.value.plotName = newName;
      handlePopupSave();
    },
    updatePlotId: () => {
      handlePopupSave();
    },
    updatePlotTagList: handleUpdatePlotTagList
  });
  popupApp.value.mount(container);

  currentPopup = new mapboxgl.Popup()
    .setLngLat(e.lngLat.toArray())
    .setDOMContent(container)
    .addTo(map.value);
};
onMounted(() => {
  const ti = setTimeout(() => {
    map.value.on('click', prop.fillLayerKey, queryRenderedFeatures);
    watch(
      () => isochronousFillLayer.value.drawing,
      (newV, oldV) => {
        if (!newV && oldV) {
          nextTick(() => {
            editLineIndex = isochronousFillLayer.value.features.length - 1 || 0;
            isochronousFillLayer.value.features[editLineIndex] &&
              handleEditIsochronousProp(mapClickPoint.value);
          });
        }
      }
    );
    clearTimeout(ti);
  }, 1000);
});
onBeforeUnmount(() => {
  map.value.off('click', prop.fillLayerKey, queryRenderedFeatures);
});

// 处理线段颜色
const handleLineStyle = () => {
  const item = DASH_PATTERNS.find(
    (item: any) =>
      item.code === editIsochronousProp.value.styleJson.dasharrayLabel
  );
  editIsochronousProp.value.styleJson.dasharray = item ? item.value : [];
  const properties =
    isochronousFillLayer.value.features[editLineIndex].properties;
  const newPropperties = {
    ...properties,
    ...editIsochronousProp.value,
    lineColor: editIsochronousProp.value.styleJson.lineColor,
    fillColor: editIsochronousProp.value.styleJson.fillColor,
    width: editIsochronousProp.value.styleJson.width,
    dasharray: editIsochronousProp.value.styleJson.dasharray
  };
  isochronousFillLayer.value.features[editLineIndex].properties =
    newPropperties;
  isochronousLineLayer.value.features[editLineIndex].properties =
    newPropperties;

  isochronousFillLayer.value.features[editLineIndex].properties.styleJson =
    editIsochronousProp.value.styleJson;
  isochronousFillLayer.value.changeFeatures();
  isochronousLineLayer.value.features[editLineIndex].properties.styleJson =
    editIsochronousProp.value.styleJson;
  isochronousLineLayer.value.changeFeatures();
};

// 处理面积显示隐藏
const handleAreaDisplay = (val: boolean) => {
  isochronousTips.value[editLineIndex].getElement().style.display = val
    ? ''
    : 'none';
  handlePopupSave();
};
</script>
<script lang="ts">
export default {
  name: 'EditIsochronous'
};
</script>

<template>
  <div class="setting-container">
    <h4 class="mg-t-10">样式</h4>
    <!-- 线段颜色 -->
    <div class="option-row">
      <span class="mg-t-5">线段颜色</span>
      <div>
        <el-color-picker
          v-model="editIsochronousProp.styleJson.lineColor"
          show-alpha
          @change="handlePopupSave"
        />
      </div>
    </div>
    <!-- 线段宽度 -->
    <div class="option-row">
      <span class="mg-t-5">线段宽度</span>
      <div>
        <el-slider
          v-model="editIsochronousProp.styleJson.width"
          style="width: 218px"
          :step="1"
          size="small"
          :min="1"
          :max="20"
          @change="handlePopupSave"
        />
      </div>
    </div>
    <!-- 线形状 -->
    <div class="option-row">
      <span class="mg-t-5">线型</span>
      <div>
        <!-- 下拉项，选取不同线型 -->
        <el-select
          v-model="editIsochronousProp.styleJson.dasharrayLabel"
          size="small"
          style="width: 218px"
          @change="handlePopupSave"
        >
          <el-option
            v-for="(item, i) in DASH_PATTERNS"
            :key="i"
            :label="item.label"
            :value="item.code"
          />
        </el-select>
      </div>
    </div>
    <!-- 填充颜色 -->
    <div class="option-row">
      <span class="mg-t-5">填充颜色</span>
      <div>
        <el-color-picker
          v-model="editIsochronousProp.styleJson.fillColor"
          show-alpha
          @change="handlePopupSave"
        />
      </div>
    </div>
    <!-- 显示面积 -->
    <div class="option-row">
      <span class="mg-t-3">测量标注</span>
      <div>
        <el-switch
          v-model="editIsochronousProp.styleJson.showArea"
          size="small"
          @change="handleAreaDisplay"
        />
      </div>
    </div>
    <slot></slot>
  </div>
</template>

<style scoped lang="scss">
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

    .font-set-container {
      @include flex(row, flex-start, center);

      > svg {
        cursor: pointer;
        margin: 0 5px;
        border: 1px solid #d3d3d3;
        padding: 2px;
      }
    }
  }
}
</style>
