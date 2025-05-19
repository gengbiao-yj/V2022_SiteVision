<script setup lang="ts">
import {
  getUserPlotTags,
  saveUserPlot,
  saveUserPlotTags,
  delUserPlot
} from '@/apis/user';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import { UploadProps } from 'element-plus';
import { handleCreatePopupEditor } from '@/views/Map/components/utils/PopupEditor';
import { App } from 'vue';
import { Marker } from 'mapbox-gl';

const prop = defineProps({
  handlePopupClose: {
    type: Function,
    required: true
  },
  handlePointClick: {
    type: Function,
    required: true
  },
  userId: {
    type: Number,
    required: true
  }
});

const currentEditPoint = inject('currentEditPoint') as any;
const plotTagList = inject('plotTagList') as any;
const measure = inject('measure') as any;
const disabled = inject('disabled') as any;
const startDelete = inject('startDelete') as any;

const svgList = reactive([
  '#star',
  '#pennant',
  '#local-gm4na1j0',
  '#local-pin-gm4nafgm',
  '#local-two-gm4neg8h',
  '#pin-gm4nm3a9',
  '#pushpin-gm4nm9cn'
]);
const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL?.split('.cn/') as string[];
const fileUrl = `${baseURLArr[0]}.cn/`;
const editPointProp = ref<any>({
  styleJson: {
    svg: '',
    image: '',
    imageList: [],
    color: '#0066ff', // 图标用svg展示时适用
    size: 24,
    showLngLat: false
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
          marker.getElement().querySelector('span')?.click();
          ElMessage.success('操作成功');
        }
      });
    });
  }
};

// popup 关闭执行数据保存
const handlePopupSave = () => {
  if (!editPointProp.value.plotType) return;
  editPointProp.value.plotTagId = plotTagId.value;
  const data = JSON.parse(JSON.stringify(editPointProp.value));
  data.styleJson = JSON.stringify(data.styleJson);
  saveUserPlot(data).then((res: any) => {
    if (res.code === 200) {
      ElMessage.success('保存成功');
      if (
        data.latitude === editPointProp.value.latitude &&
        !editPointProp.value.id
      ) {
        editPointProp.value.id = res.data;
      }
    }
  });
};
// prop.handlePopupClose(handlePopupSave);
prop.handlePointClick(() => {
  !disabled.value && !startDelete.value && (measure.value = '456001');
  if (startDelete.value) {
    handleDeletePlotTag(
      currentEditPoint.value.properties.id,
      currentEditPoint.value.marker
    );
    return;
  }
});

watch(
  () => currentEditPoint.value,
  val => {
    if (val) {
      popupApp.value?.unmount();
      editPointProp.value = val.properties;
      const container = document.createElement('div');
      if (!val.properties.plotType) {
        editPointProp.value.plotType = '456001';
        editPointProp.value.userId = prop.userId;
        editPointProp.value.longitude = val.properties.longitude;
        editPointProp.value.latitude = val.properties.latitude;
        editPointProp.value.plotTagId = '';
        editPointProp.value.plotName = '';
      }
      plotTagId.value = editPointProp.value.plotTagId;
      popupApp.value = createApp(PopupEditor, {
        plotName: editPointProp.value.plotName,
        plotTagList: plotTagList,
        userId: prop.userId,
        plotTagId: plotTagId,
        disabled: disabled,
        updatePlotName: (newName: string) => {
          editPointProp.value.plotName = newName;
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

// 符号图片上传成功后处理
const handleSymbolSuccess: UploadProps['onSuccess'] = (res: any) => {
  if (res.code === 200) {
    editPointProp.value.styleJson.imageList.push(res.data);
  }
};

// 处理点位经纬度的展示与隐藏
const handleCurPointLnglatDisplay = (val: boolean) => {
  const el = currentEditPoint.value?.marker.getElement();
  if (el) {
    const lnglagEl = el.querySelector('.lnglat-container');
    lnglagEl && (lnglagEl.style.display = val ? '' : 'none');
    handlePopupSave();
  }
};

// 处理点位符号的大小（svg、img）
const handleCurPointSymbolSize = (val: number) => {
  const el = currentEditPoint.value?.marker.getElement();
  if (el) {
    const svgEl = el.querySelector('svg');
    svgEl && (svgEl.style.width = `${val}px`);
    svgEl && (svgEl.style.height = `${val}px`);
    const imgEl = el.querySelector('img');
    imgEl && (imgEl.style.width = `${val}px`);
    // imgEl && (imgEl.style.height = `${val}px`);
    handlePopupSave();
  }
};

// 处理点位svg的颜色
const handleCurPointSvgColor = (color: string) => {
  const el = currentEditPoint.value?.marker.getElement();
  if (el) {
    const svgEl = el.querySelector('svg');
    svgEl && (svgEl.style.color = color);
    handlePopupSave();
  }
};

// 处理点位图片的url
const handleCurPointImgUrl = (url: string) => {
  const el = currentEditPoint.value?.marker.getElement();
  if (el) {
    const imgEl = el.querySelector('img');
    const svgEl = el.querySelector('svg');
    imgEl && (imgEl.src = url);
    editPointProp.value.styleJson.image = url;
    editPointProp.value.styleJson.svg = '';
    svgEl && (svgEl.style.display = 'none');
    imgEl && (imgEl.style.display = '');
    handlePopupSave();
  }
};

// 处理点位svg的href
const handleCurPointSvgHref = (href: string) => {
  const el = currentEditPoint.value?.marker.getElement();
  if (el) {
    const imgEl = el.querySelector('img');
    const svgEl = el.querySelector('svg');
    const useEl = svgEl?.querySelector('use');
    editPointProp.value.styleJson.image = '';
    editPointProp.value.styleJson.svg = href;
    if (useEl) {
      useEl.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', href);
      useEl.setAttribute('href', href); // 现代浏览器
    }
    svgEl && (svgEl.style.display = '');
    imgEl && (imgEl.style.display = 'none');
    handlePopupSave();
  }
};
</script>
<script lang="ts">
export default {
  name: 'EditPoint'
};
</script>

<template>
  <div class="setting-container">
    <h4 class="mg-t-10">样式</h4>
    <!-- 符号 -->
    <div class="option-row">
      <span class="mg-t-5">符号</span>
      <div class="point-symbol-container">
        <div class="img-container">
          <div v-for="(e, i) in editPointProp.styleJson.imageList" :key="e">
            <el-image
              :src="fileUrl + e"
              @click.stop="handleCurPointImgUrl(fileUrl + e)"
            />
            <el-icon
              class="delete-icon"
              @click.stop="editPointProp.styleJson.imageList.splice(i, 1)"
              ><DeleteFilled
            /></el-icon>
          </div>
          <el-upload
            class="img-uploader"
            :action="`${baseURL}/SitesVision-system/layer/uploadIcon`"
            :show-file-list="false"
            :on-success="handleSymbolSuccess"
          >
            <el-icon class="uploader-icon"><Plus /></el-icon>
          </el-upload>
        </div>
        <div class="svg-container">
          <div
            v-for="(e, i) in svgList"
            :key="i"
            @click.stop="handleCurPointSvgHref(e)"
          >
            <svg class="icon svg-18" aria-hidden="true">
              <use :href="e"></use>
            </svg>
          </div>
        </div>
      </div>
    </div>
    <!-- 颜色（svg 图标用） -->
    <div class="option-row">
      <span class="mg-t-5">颜色</span>
      <div>
        <el-color-picker
          v-model="editPointProp.styleJson.color"
          show-alpha
          @change="handleCurPointSvgColor"
        />
      </div>
    </div>
    <!-- 符号大小（包括svg、img） -->
    <div class="option-row">
      <span class="mg-t-5">符号大小</span>
      <div>
        <el-input-number
          v-model="editPointProp.styleJson.size"
          :min="1"
          :max="32"
          size="small"
          @change="handleCurPointSymbolSize"
        />
      </div>
    </div>
    <!-- 测量标注（是否展示经纬度） -->
    <div class="option-row">
      <span class="mg-t-3">测量标注</span>
      <div>
        <el-switch
          v-model="editPointProp.styleJson.showLngLat"
          size="small"
          @change="handleCurPointLnglatDisplay"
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

    // 标绘点-符号属性设置
    > .point-symbol-container {
      // svg 图标
      > .svg-container {
        @include flex(row, flex-start, center);
        margin-top: 5px;
        border-top: 1px solid #cccccc;

        > div {
          width: 30px;
          height: 30px;
          margin: 5px 5px 10px 0;
          border: 1px solid #cccccc;
          border-radius: 3px;
          @include flex(row, center, center);

          &:hover {
            border-color: #0066ff;
            cursor: pointer;
          }
        }
      }
      // 图片
      > .img-container {
        @include flex(row, flex-start, center);

        > div {
          width: 30px;
          height: 30px;
          border: 1px dashed #ccc;
          border-radius: 6px;
          cursor: pointer;
          position: relative;
          margin: 5px 5px 5px 0;

          &:hover {
            border-color: var(--el-color-primary);
          }

          .el-icon.delete-icon {
            font-size: 12px;
            color: #ff1919;
            position: absolute;
            top: -5px;
            right: -5px;
            cursor: pointer;
          }
        }

        // 上传符号图片
        .img-uploader {
          &::v-deep {
            .el-upload {
              width: 30px;
              height: 30px;
              //border: 1px dashed #ccc;
              //border-radius: 6px;
              cursor: pointer;
              position: relative;
              overflow: unset !important;
              transition: var(--el-transition-duration-fast);
            }

            .el-upload:hover {
              border-color: var(--el-color-primary);
            }

            .el-icon.uploader-icon {
              font-size: 16px;
              color: #8c939d;
              text-align: center;
            }
          }
        }
      }
    }
  }
}
</style>
