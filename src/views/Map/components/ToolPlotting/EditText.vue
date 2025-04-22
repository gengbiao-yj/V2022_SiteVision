<script setup lang="ts">
import {
  delUserPlot,
  getUserPlotTags,
  saveUserPlot,
  saveUserPlotTags
} from '@/apis/user';
import { handleCreatePopupEditor } from '@/views/Map/components/utils/PopupEditor';
import { App } from 'vue';
import { Marker } from 'mapbox-gl';

const prop = defineProps({
  handlePopupClose: {
    type: Function,
    required: true
  },
  handleTextClick: {
    type: Function,
    required: true
  },
  userId: {
    type: Number,
    required: true
  }
});

const currentEditText = inject('currentEditText') as any;
const plotTagList = inject('plotTagList') as any;
const measure = inject('measure') as any;
const disabled = inject('disabled') as any;
const startDelete = inject('startDelete') as any;

const editTextProp = ref<any>({
  styleJson: {
    color: '#0066ff', // 字体颜色
    size: 20, // 字体大小
    fontWeight: 'normal', // 字体加粗 500、600
    fontStyle: 'normal', // 字体倾斜 'italic'、'oblique'、'normal'
    textAlign: 'center', // 文字对齐方式 'left'、'center'、'right'
    text: '文字信息', // 文字内容
    backgroundColor: '#fff', // 背景颜色
    backgroundWidth: 120, // 背景宽度
    backgroundHeight: 24 // 背景高度
  }
});
const popupApp = ref<App | null>(null);
const { PopupEditor } = handleCreatePopupEditor();
const plotTagId = ref('');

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
const handleDeletePlotTag = (id: number, marker: Marker) => {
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
          marker.getElement().querySelector('.close-btn')?.click();
          ElMessage.success('操作成功');
        }
      });
    });
  }
};

// popup 关闭执行数据保存
const handlePopupSave = () => {
  if (!editTextProp.value.plotType) return;
  editTextProp.value.plotTagId = plotTagId.value;
  const data = JSON.parse(JSON.stringify(editTextProp.value));
  data.styleJson = JSON.stringify(data.styleJson);
  saveUserPlot(data).then((res: any) => {
    if (res.code === 200) {
      ElMessage.success('保存成功');
      if (
        data.latitude === editTextProp.value.latitude &&
        !editTextProp.value.id
      ) {
        editTextProp.value.id = res.data;
      }
    }
  });
};
// prop.handlePopupClose(handlePopupSave);
prop.handleTextClick(() => {
  !disabled.value && !startDelete.value && (measure.value = '456005');
  if (startDelete.value) {
    handleDeletePlotTag(
      currentEditText.value.properties.id,
      currentEditText.value.marker
    );
    return;
  }
});

watch(
  () => currentEditText.value,
  val => {
    if (val) {
      popupApp.value?.unmount();
      editTextProp.value = val.properties;
      const container = document.createElement('div');
      if (!val.properties.plotType) {
        editTextProp.value.plotType = '456005';
        editTextProp.value.userId = prop.userId;
        editTextProp.value.longtitude = val.properties.longtitude;
        editTextProp.value.latitude = val.properties.latitude;
        editTextProp.value.plotTagId = '';
        editTextProp.value.plotName = '';
      }
      plotTagId.value = editTextProp.value.plotTagId;
      popupApp.value = createApp(PopupEditor, {
        plotName: editTextProp.value.plotName,
        plotTagList: plotTagList,
        userId: prop.userId,
        plotTagId: plotTagId,
        disabled: disabled,
        updatePlotName: (newName: string) => {
          editTextProp.value.plotName = newName;
          handlePopupSave();
        },
        updatePlotId: () => {
          handlePopupSave();
        },
        updatePlotTagList: handleUpdatePlotTagList
      });
      popupApp.value.mount(container);
      nextTick(() => {
        val.marker.getPopup().setDOMContent(container);
      });
    }
  }
);

// 处理字体内容
const handleFontText = (val: string) => {
  const el = currentEditText.value?.marker.getElement();
  if (el) {
    const text = el.querySelector('.text-content');
    if (text) {
      text.innerText = val;
      editTextProp.value.styleJson.text = val;
    }
    handlePopupSave();
  }
};

// 字体加粗
const handleFontWeight = () => {
  const el = currentEditText.value?.marker.getElement();
  if (el) {
    const container = el.querySelector('.text-container');
    if (container) {
      const val = container.style.fontWeight === 'bold' ? 'normal' : 'bold';
      container.style.fontWeight = val;
      editTextProp.value.styleJson.fontWeight = val;
    }
    handlePopupSave();
  }
};

// 字体倾斜
const handleFontItalic = () => {
  const el = currentEditText.value?.marker.getElement();
  if (el) {
    const container = el.querySelector('.text-container');
    if (container) {
      const val = container.style.fontStyle === 'italic' ? 'normal' : 'italic';
      container.style.fontStyle = val;
      editTextProp.value.styleJson.fontStyle = val;
    }
    handlePopupSave();
  }
};

// 字体对齐
const handleFontAlign = (val: string) => {
  const el = currentEditText.value?.marker.getElement();
  if (el) {
    const container = el.querySelector('.text-container');
    if (container) {
      container.style.textAlign = val;
      editTextProp.value.styleJson.textAlign = val;
    }
    handlePopupSave();
  }
};

// 字体颜色
const handleTextColor = (val: string) => {
  const el = currentEditText.value?.marker.getElement();
  if (el) {
    const container = el.querySelector('.text-container');
    if (container) {
      container.style.color = val;
      editTextProp.value.styleJson.color = val;
    }
    handlePopupSave();
  }
};

// 字体大小
const handleTextFontSize = (val: number) => {
  const el = currentEditText.value?.marker.getElement();
  if (el) {
    const container = el.querySelector('.text-container');
    if (container) {
      container.style.fontSize = val + 'px';
      editTextProp.value.styleJson.size = val;
    }
    handlePopupSave();
  }
};

// 处理背景色
const handleTextBgColor = (val: string) => {
  const el = currentEditText.value?.marker.getElement();
  if (el) {
    const container = el.querySelector('.text-container');
    if (container) {
      container.style.backgroundColor = val;
      editTextProp.value.styleJson.backgroundColor = val;
    }
    handlePopupSave();
  }
};

// 处理背宽度
const handleTextBgWidth = (val: string) => {
  const el = currentEditText.value?.marker.getElement();
  if (el) {
    const container = el.querySelector('.text-container');
    if (container) {
      container.style.width = val + 'px';
      editTextProp.value.styleJson.backgroundWidth = val;
    }
    handlePopupSave();
  }
};

// 处理背高度
const handleTextBgHeight = (val: string) => {
  const el = currentEditText.value?.marker.getElement();
  if (el) {
    const container = el.querySelector('.text-container');
    if (container) {
      container.style.height = val + 'px';
      container.style.lineHeight = val + 'px';
      editTextProp.value.styleJson.backgroundHeight = val;
    }
    handlePopupSave();
  }
};
</script>
<script lang="ts">
export default {
  name: 'EditText'
};
</script>

<template>
  <div class="setting-container">
    <h4 class="mg-t-10">样式</h4>
    <!-- 内容 -->
    <div class="option-row">
      <span class="mg-t-5">内容</span>
      <div>
        <el-input
          v-model="editTextProp.styleJson.text"
          size="small"
          @change="handleFontText"
        />
      </div>
    </div>
    <!-- 格式 -->
    <div class="option-row">
      <span class="mg-t-5">格式</span>
      <div class="font-set-container">
        <!-- 加粗 -->
        <svg class="icon svg-24" aria-hidden="true" @click="handleFontWeight">
          <use href="#text-bold-gmh8o0mc"></use>
        </svg>
        <!-- 倾斜 -->
        <svg class="icon svg-24" aria-hidden="true" @click="handleFontItalic">
          <use href="#text-italic"></use>
        </svg>
        <!-- 左对齐 -->
        <svg
          class="icon svg-24"
          aria-hidden="true"
          style="margin-left: auto"
          @click="handleFontAlign('left')"
        >
          <use href="#align-text-left"></use>
        </svg>
        <!-- 居中 -->
        <svg
          class="icon svg-24"
          aria-hidden="true"
          @click="handleFontAlign('center')"
        >
          <use href="#align-text-center"></use>
        </svg>
        <!-- 右对齐 -->
        <svg
          class="icon svg-24"
          aria-hidden="true"
          @click="handleFontAlign('right')"
        >
          <use href="#align-text-right"></use>
        </svg>
      </div>
    </div>
    <!-- 字体颜色 -->
    <div class="option-row">
      <span class="mg-t-5">字体颜色</span>
      <div>
        <el-color-picker
          v-model="editTextProp.styleJson.color"
          show-alpha
          @change="handleTextColor"
        />
      </div>
    </div>
    <!-- 字体大小 -->
    <div class="option-row">
      <span class="mg-t-5">字体大小</span>
      <div>
        <el-slider
          v-model="editTextProp.styleJson.size"
          style="width: 218px"
          :step="1"
          size="small"
          :min="12"
          :max="60"
          @change="handleTextFontSize"
        />
      </div>
    </div>
    <!-- 背景颜色 -->
    <div class="option-row">
      <span class="mg-t-5">背景颜色</span>
      <div>
        <el-color-picker
          v-model="editTextProp.styleJson.backgroundColor"
          show-alpha
          @change="handleTextBgColor"
        />
      </div>
    </div>
    <!-- 背景宽度 -->
    <div class="option-row">
      <span class="mg-t-5">背景宽度</span>
      <div>
        <el-slider
          v-model="editTextProp.styleJson.backgroundWidth"
          style="width: 218px"
          :step="1"
          size="small"
          :min="10"
          :max="1000"
          @change="handleTextBgWidth"
        />
      </div>
    </div>
    <!-- 背景高度 -->
    <div class="option-row">
      <span class="mg-t-5">背景高度</span>
      <div>
        <el-slider
          v-model="editTextProp.styleJson.backgroundHeight"
          style="width: 218px"
          :step="1"
          size="small"
          :min="10"
          :max="200"
          @change="handleTextBgHeight"
        />
      </div>
    </div>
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
