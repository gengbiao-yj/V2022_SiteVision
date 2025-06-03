<!-- 新增报告信息 -->
<script setup lang="ts">
import { getPointInfo, savePointInfo } from '@/apis/user';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import type { UploadProps, FormInstance } from 'element-plus';
import { basicStore } from '@/pinia';
import { getRegeo } from '@/apis/amap';
import { storage } from '@/utils';
import PopulationPassengerFlowSimpleAnalysis from '@/views/Map/Report/PopulationPassengerFlowSimpleAnalysis.vue';
import BusinessDistrictSimpleAnalysis from '@/views/Map/Report/BusinessDistrictSimpleAnalysis.vue';
import TrafficSimpleAnalysis from '@/views/Map/Report/TrafficSimpleAnalysis.vue';
import CompetitiveSimpleAnalysis from '@/views/Map/Report/CompetitiveSimpleAnalysis.vue';

const props = defineProps({
  feature: {
    type: Object,
    required: true
  },
  layerId: {
    type: Number,
    required: true
  }
});
const emit = defineEmits(['submitSuccess']);
const watcher = watch(
  () => props.feature,
  (val: any) => {
    form.value = {};
    adcode.value = '';
    layerId.value = props.feature.properties.layerId;
    handleGetPointInfo();
  }
);

const colors = [
  '#106ffc',
  '#f893f8',
  '#7891b7',
  '#fcac5c',
  '#49d6f8',
  '#7cef03',
  '#ffff3a',
  '#4d914d',
  '#fc10f0'
];
provide('colors', colors);
const adcode = ref('');
const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL?.split('.cn/') as string[];
const fileUrl = `${baseURLArr[0]}.cn/`;
const layerId = ref<number>(0); // 图层ID
const config = ref<any>({}); // 配置项
const form = ref<any>({}); // 表单数据
const userInfo = basicStore.getUserInfo();
const rules = ref<any>({});
const formRef = ref<FormInstance>();
const activeNames = ref(['1', '2', '3']);

// 查询点位信息
const handleGetPointInfo = () => {
  getPointInfo({
    pointId: 0,
    layerId: layerId.value,
    evaluationType: props.feature.properties.evaluationType || '',
    cusNo: userInfo.cusNo
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      config.value = data.config.filter((e: any) => e.isShow === 1);
      config.value.forEach((e: any) => {
        if (e.isRequired === 1) {
          rules.value[e.joinColName] = [
            {
              required: true,
              message: '请填选信息',
              trigger: 'change'
            }
          ];
        }
      });
      form.value = data.data;
      form.value.Longitude = props.feature.properties.centerPoint[0];
      form.value.Latitude = props.feature.properties.centerPoint[1];
      form.value.CreateDate = new Date().toLocaleString();
      form.value.Creator = userInfo.userName;
      const layerType = props.feature.properties.layerType;
      if (layerType === 30) {
        form.value.Location = props.feature.geometry.coordinates;
      }
      if (props.feature.properties.evaluationType === 1) {
        // 评估报告-等时圈类型、时间范围
        form.value.Def2 = props.feature.properties.isochronousType;
        form.value.Def3 = props.feature.properties.minutes;
      } else if (props.feature.properties.evaluationType === 2) {
        // 评估报告-缓冲区半径
        form.value.Def2 = props.feature.properties.radius + 'm';
      }
      if (!form.value.Address) {
        getRegeo(`${form.value.Longitude},${form.value.Latitude}`).then(
          (res: any) => {
            form.value.Address = res.regeocode.formatted_address;
            adcode.value = res.regeocode.addressComponent.adcode;
            form.value.Def1 = res.regeocode.addressComponent.adcode; // def1 存放 adcode 行政编码
          }
        );
      }
    }
  });
};

// 图层图标上传前约束
const beforeAvatarUpload: UploadProps['beforeUpload'] = rawFile => {
  if (rawFile.size / 1024 / 1024 > 2) {
    ElMessage.error('图标大小不得超过2MB！');
    return false;
  }
  return true;
};

// 图标上传成功后处理
const handleAvatarSuccess: UploadProps['onSuccess'] = (
  res,
  uploadFile,
  uploadFiles,
  joinColName: string
) => {
  if (res.code === 200) {
    form.value[joinColName] = res.data;
  }
};

// 保存信息
const handleSave = () => {
  formRef.value &&
    formRef.value.validate(valid => {
      if (valid) {
        form.value.id = 0;
        form.value.userId = userInfo.userId;
        savePointInfo(form.value).then(res => {
          if (res.code === 200) {
            ElMessage.success('保存成功！');
            form.value = {};
            emit('submitSuccess', res.data);
            layerId.value = 0;
          }
        });
      }
    });
};

// 查看多边形分析报告
const handleReport = () => {
  const reportLngLat = {
    lng: form.value.Longitude,
    lat: form.value.Latitude,
    location: form.value.Location,
    address: form.value.Address,
    reportType: form.value.reportType
  };
  storage.setSession('reportLngLat', reportLngLat);
  const ti = setTimeout(() => {
    const _origin = window.location.href.split('/#/')[0];
    window.open(
      `${_origin}/#/Report?id=${form.value.ID}&layerId=${form.value.layerId}`
    );
    clearTimeout(ti);
  }, 50);
};

onUnmounted(() => {
  watcher();
});
</script>
<script lang="ts">
export default {
  name: 'CreateReportFeaturesItem'
};
</script>

<template>
  <div class="info-container">
    <!-- 功能按钮组 -->
    <el-row>
      <el-button size="small" type="primary" @click="handleSave"
        >保 存</el-button
      >
      <el-button
        v-if="form.layerType === 30"
        size="small"
        style="margin-left: auto"
        @click="handleReport"
        >报 告</el-button
      >
    </el-row>
    <!-- 信息表单 -->
    <div class="collapse-container">
      <el-scrollbar>
        <el-collapse v-model="activeNames" class="mg-t-10">
          <el-collapse-item title="基本信息" name="1">
            <el-form
              ref="formRef"
              :model="form"
              :rules="rules"
              label-width="120px"
              label-position="left"
              size="small"
            >
              <el-row>
                <el-col :span="24">
                  <el-form-item
                    v-for="(e, i) in config"
                    :key="i"
                    :label="e.attributeName"
                    :prop="e.joinColName"
                  >
                    <!-- 文本 -->
                    <el-input
                      v-if="e.colType === '449001'"
                      v-model="form[e.joinColName]"
                      :readonly="e.isReadOnly === 1"
                    />
                    <!-- 数值 -->
                    <el-input
                      v-if="e.colType === '449002'"
                      v-model="form[e.joinColName]"
                      :readonly="e.isReadOnly === 1"
                      type="number"
                    />
                    <!-- 下拉列表 -->
                    <el-select
                      v-if="e.colType === '449003'"
                      v-model="form[e.joinColName]"
                      :disabled="e.isReadOnly === 1"
                      style="width: 100%"
                    >
                      <el-option
                        v-for="item in e.distItemList"
                        :key="item.dictCode"
                        :label="item.typeName"
                        :value="item.dictCode"
                      />
                    </el-select>
                    <!-- 时间 -->
                    <el-date-picker
                      v-if="e.colType === '449004'"
                      v-model="form[e.joinColName]"
                      :readonly="e.isReadOnly === 1"
                      type="datetime"
                    />
                    <!-- 图片上传 -->
                    <el-input
                      v-if="e.colType === '449005'"
                      v-model="form[e.joinColName]"
                      :readonly="e.isReadOnly === 1"
                      style="display: none !important"
                    />
                    <el-upload
                      v-if="e.colType === '449005'"
                      class="icon-uploader"
                      :action="`${baseURL}/SitesVision-system/layer/uploadIcon`"
                      :disabled="e.isReadOnly === 1"
                      :show-file-list="false"
                      :on-success="
                        (res, uploadFile, uploadFiles) =>
                          handleAvatarSuccess(
                            res,
                            uploadFile,
                            uploadFiles,
                            e.joinColName
                          )
                      "
                      :before-upload="beforeAvatarUpload"
                    >
                      <el-image
                        v-if="form[e.joinColName]"
                        :src="fileUrl + form[e.joinColName]"
                        class="avatar"
                        @click.stop
                      />
                      <el-icon
                        v-if="form[e.joinColName] && e.isReadOnly === 0"
                        class="delete-icon"
                        @click.stop="form[e.joinColName] = ''"
                        ><Delete
                      /></el-icon>
                      <el-icon
                        v-if="!form[e.joinColName] && e.isReadOnly === 0"
                        class="uploader-icon"
                        ><Plus
                      /></el-icon>
                    </el-upload>
                    <!-- 文本域 -->
                    <el-input
                      v-if="e.colType === '449006'"
                      v-model="form[e.joinColName]"
                      autosize
                      type="textarea"
                    />
                  </el-form-item>
                </el-col>
              </el-row>
            </el-form>
          </el-collapse-item>
          <el-collapse-item title="人口与客流" name="2">
            <PopulationPassengerFlowSimpleAnalysis
              v-if="adcode"
              :location="form.Location"
            />
          </el-collapse-item>
          <el-collapse-item title="商圈" name="3">
            <BusinessDistrictSimpleAnalysis
              v-if="adcode"
              :lat="form.Latitude"
              :lng="form.Longitude"
              :location="form.Location"
              :adcode="adcode"
            />
          </el-collapse-item>
          <el-collapse-item title="交通" name="4">
            <TrafficSimpleAnalysis v-if="adcode" :location="form.Location" />
          </el-collapse-item>
          <el-collapse-item title="竞品" name="5">
            <CompetitiveSimpleAnalysis
              v-if="adcode"
              :location="form.Location"
              :cus-no="userInfo.cusNo"
            />
          </el-collapse-item>
        </el-collapse>
      </el-scrollbar>
    </div>
  </div>
</template>

<style scoped lang="scss">
.info-container {
  margin-top: 10px;

  .collapse-container {
    height: calc(100vh - 84px);
    overflow-y: auto;
  }

  &::v-deep {
    .el-form {
      padding-right: 10px;
    }
    .el-collapse {
      border-top: unset !important;
      border-bottom: unset !important;
    }

    .el-collapse-item {
      border: 1px solid #ddd !important;
      border-radius: 5px !important;
      margin-bottom: 10px;
      padding-left: 10px;
    }

    .el-collapse-item__header {
      background-color: unset !important;
      border-bottom: unset !important;
    }

    .el-collapse-item__wrap {
      background-color: unset !important;
      border-bottom: unset !important;
    }

    .el-collapse-item__content {
      padding-bottom: unset !important;
    }

    .el-scrollbar__bar {
      right: -6px !important;
    }
  }

  // 上传图标
  .icon-uploader {
    &::v-deep {
      .el-upload {
        width: 100px;
        height: 100px;
        border: 1px dashed #3d3d3d;
        border-radius: 6px;
        cursor: pointer;
        position: relative;
        overflow: hidden;
        transition: var(--el-transition-duration-fast);
      }

      .el-upload:hover {
        border-color: var(--el-color-primary);
      }

      .el-icon.uploader-icon {
        font-size: 28px;
        color: #8c939d;
        text-align: center;
      }

      .el-icon.delete-icon {
        font-size: 16px;
        color: #ff1919;
        position: absolute;
        top: 2px;
        right: 2px;
        cursor: pointer;
      }
    }
  }

  .layer-select-container {
    margin-top: 30px;
    > div {
      margin: 5px;
      box-shadow: 0 0 10px #ccc;
      border-radius: 10px;
      padding: 10px;

      > div {
        @include flex(row, flex-start, center);
        flex-wrap: wrap;

        > div {
          width: 100px;
          height: 130px;
          margin: 10px;
          border: 1px solid #aaa;
          border-radius: 5px;
          padding: 5px;
          cursor: pointer;
          position: relative;
          @include flex(column, flex-start, center);

          &:hover {
            border: 1px dashed var(--el-color-primary);
          }

          &.layer-selected {
            border: 2px solid var(--el-color-primary);
          }

          > span {
            padding: 3px 5px;
            font-size: 14px;
            font-weight: 600;
            color: #333;
          }
        }
      }
    }
  }
}
</style>
