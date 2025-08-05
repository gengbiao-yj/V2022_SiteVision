<!-- 图层数据信息编辑 -->
<script setup lang="ts">
/* eslint-disable */
import { getPointInfo, savePointInfo, delPointInfo } from '@/apis/user';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import {
  UploadProps,
  FormInstance,
  ElMessageBox,
  ElMessage
} from 'element-plus';
import { useI18n } from 'vue-i18n';
import { busEmit } from '@/utils/hooks';
import { basicStore } from '@/pinia';
import { isIframe, logOperation, storage } from '@/utils';
import BusinessDistrictSimpleAnalysis from '@/views/Map/Report/BusinessDistrictSimpleAnalysis.vue';
import TrafficSimpleAnalysis from '@/views/Map/Report/TrafficSimpleAnalysis.vue';
import CompetitiveSimpleAnalysis from '@/views/Map/Report/CompetitiveSimpleAnalysis.vue';
import PopulationPassengerFlowSimpleAnalysis from '@/views/Map/Report/PopulationPassengerFlowSimpleAnalysis.vue';
import { callTheExternalInterface } from '@/views/Map/ExternalCommunicationProcessing';
import { handleInitPointLayerChangeGeo } from '@/views/Map/components/utils/MapPointLayerFeatureChangeGeo';
import {
  handleInitFillLayerChangeGeo,
  resetFillLayerChangeGeo,
  updatedCoordinates
} from '@/views/Map/components/utils/MapFillLayerFeatureChangeGeo';
import { filterTreeRef } from '@/views/Map/utils';

const userInfo = basicStore.getUserInfo();

const props = defineProps({
  feature: {
    type: Object,
    required: true
  }
});

const emit = defineEmits(['delSuccess']);
const watcher = watch(
  () => props.feature,
  (val: any) => {
    id.value = val.properties.id;
    layerId.value = val.properties.layerId;
    isReport.value = 0;
    handleGetPointInfo().then(() => {
      isReport.value = val.properties.isReport || 0;
    });
  }
);
const _isIframe = ref<boolean>(isIframe());
const { t: $t } = useI18n();
const dialogVisible = ref(false);
const swPositionId = _isIframe.value ? userInfo.swPositionId.split('-') : [];
const swPositionName = _isIframe.value
  ? userInfo.swPositionName.split('-')
  : [];
const swPositions = _isIframe.value
  ? swPositionId.map((e, i) => ({
      value: e,
      label: swPositionName[i]
    }))
  : [];
const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL?.split('.cn/') as string[];
const fileUrl = `${baseURLArr[0]}.cn/`;
const id = ref<number>(0); // 数据Id用于查询
const layerId = ref<number>(0); // 图层ID
const isReport = ref<number>(0); // 是否报告图层（用于判断是否展示报告简要信息）
const config = ref<any>({}); // 配置项
const form = ref<any>({}); // 表单数据
const rules = ref<any>({});
const formRef = ref<FormInstance>();
const positionFormRef = ref<FormInstance>();
const activeNames = ref(['1', '2', '3']);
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

// 查询点位信息
const handleGetPointInfo = async () => {
  const { code, data } = await getPointInfo({
    pointId: id.value,
    layerId: layerId.value
  });
  if (code === 200) {
    config.value = data.config.filter((e: any) => e.isShow === 1);
    form.value = data.data;
    form.value._Longitude = data.data.Longitude;
    form.value._Latitude = data.data.Latitude;
    form.value._Location = data.data.Location;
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
    rules.value.positionId = [
      {
        required: true,
        message: '请选择岗位',
        trigger: 'change'
      }
    ];
  }
};

// 图层图标上传前约束
const beforeAvatarUpload: UploadProps['beforeUpload'] = rawFile => {
  // if (rawFile.type !== 'image/jpeg') {
  //   ElMessage.error('Avatar picture must be JPG format!');
  //   return false;
  // } else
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
  joinColName
) => {
  if (res.code === 200) {
    if (!form.value[joinColName]) form.value[joinColName] = '';
    form.value[joinColName] += `,${res.data}`;
  }
};

// 保存信息
const handleSave = () => {
  formRef.value &&
    formRef.value.validate(valid => {
      if (valid) {
        if (_isIframe.value) {
          if (swPositions.length > 1) {
            dialogVisible.value = true;
          } else {
            form.value.positionId = swPositions[0].value;
            handleSaveHttp();
          }
        } else {
          handleSaveHttp();
        }
      } else {
        return false;
      }
    });
};
const handleSaveHttp = () => {
  form.value.ID = id.value;
  form.value.userId = userInfo.userId;
  savePointInfo(form.value).then(res => {
    if (res.code === 200) {
      ElMessage.success('保存成功！');
      const apiList = props.feature.properties.apiList;
      callTheExternalInterface(apiList, layerId.value, '465001', {
        data: res.data,
        projectId: userInfo.swProjectId,
        platuserid: userInfo.swPlatuserid,
        positionId: form.value.positionId
      });

      if (newPointGeo) {
        newPointGeo.reset();
      }

      if (updatedCoordinates.value) {
        resetFillLayerChangeGeo();
      }
      const checked = filterTreeRef.value!.getCheckedKeys();
      filterTreeRef.value!.setCheckedKeys([]);
      const ti = setTimeout(() => {
        filterTreeRef.value!.setCheckedKeys(checked);
        clearTimeout(ti);
      }, 80);
    }
  });
};

const handleSwPositionConfirm = () => {
  positionFormRef.value &&
    positionFormRef.value.validate(valid => {
      if (valid) {
        dialogVisible.value = false;
        handleSaveHttp();
      } else {
        return false;
      }
    });
};

const resetGeo = () => {
  isChangeFeatureGeo.value = false;
  if (newPointGeo) {
    newPointGeo.reset();
  }
  if (updatedCoordinates.value) {
    resetFillLayerChangeGeo();
  }
  form.value.Longitude = form.value._Longitude;
  form.value.Latitude = form.value._Latitude;
  form.value.Location = form.value._Location;
};

// 删除信息
const handleDelete = () => {
  ElMessageBox.confirm('确认删除？', $t('others.warning'), {
    confirmButtonText: $t('others.ok'),
    cancelButtonText: $t('others.cancel'),
    type: 'warning'
  })
    .then(async () => {
      logOperation('删除图层信息', 'MainMap', '主页面-图层筛选', id.value);
      const { code, data } = await delPointInfo({
        pointId: id.value,
        layerId: layerId.value
      });
      if (code === 200) {
        const apiList = props.feature.properties.apiList;
        callTheExternalInterface(apiList, layerId.value, '465002', {
          data,
          projectId: userInfo.swProjectId,
          platuserid: userInfo.swPlatuserid
        });
        newPointGeo && newPointGeo.reset();
        resetFillLayerChangeGeo();
        emit('delSuccess', id.value, layerId.value);
        // 触发图层数据删除成功事件，给搜索栏删除对应数据
        busEmit('layerFeaturesItemDel', id.value, layerId.value);
        ElMessage({
          type: 'success',
          message: $t('others.deletionCompletion')
        });
      }
    })
    .catch(() => {
      ElMessage({
        type: 'info',
        message: $t('others.operationCancel')
      });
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

// 变更坐标
let newPointGeo: any;
const isChangeFeatureGeo = ref(false);
const handleChangeFeatureGeo = () => {
  isChangeFeatureGeo.value = true;
  if (form.value.layerType === 10) {
    const start: [number, number] = [form.value.Longitude, form.value.Latitude];
    newPointGeo = handleInitPointLayerChangeGeo(start);

    watch(
      () => newPointGeo.value,
      (val: any) => {
        form.value.Longitude = val[0];
        form.value.Latitude = val[1];
      }
    );
  } else if (form.value.layerType === 30) {
    const center: [number, number] = [
      form.value.Longitude,
      form.value.Latitude
    ];
    const location = form.value.Location ? JSON.parse(form.value.Location) : [];
    handleInitFillLayerChangeGeo(location, center);
    watch(
      () => updatedCoordinates.value,
      (val: any) => {
        form.value.Location = JSON.stringify(val);
      }
    );
  }
};

// 处理附件多传
let attachments: string[] = [];
const handleGetAttachments = (joinColName: string) => {
  const attachmentsStr = form.value[joinColName];
  if (!attachmentsStr) return [];
  else {
    attachments = attachmentsStr.split(',');
    return attachments;
  }
};

const handleDeleteAttachment = (joinColName: string, index: number) => {
  attachments.splice(index, 1);
  form.value[joinColName] = attachments.join(',');
};

onUnmounted(() => {
  watcher();
});
</script>
<script lang="ts">
export default {
  name: 'LayerFeaturesItemInfo'
};
</script>

<template>
  <div class="info-container">
    <el-row>
      <el-button
        v-if="form.isSystemData === 0"
        v-log-operation="{
          type: '图层信息编辑',
          pageCode: 'MainMap',
          pageName: '主页面-图层筛选',
          objectId: () => form.ID
        }"
        size="small"
        @click="handleSave"
        >保 存</el-button
      >
      <el-button
        v-if="form.isSystemData === 0"
        size="small"
        type="danger"
        @click="handleDelete"
        >删 除</el-button
      >
      <!--      && form.isReport === 1  -->
      <el-button
        v-if="isReport === 1"
        size="small"
        style="margin-left: auto"
        @click="handleReport"
        >报 告</el-button
      >
      <div
        v-if="
          (userInfo.isManageAccount === 1 ||
            form.CreateUserId === userInfo.userId) &&
          form.isSystemData === 0
        "
        style="margin-left: auto"
      >
        <el-button
          v-show="!isChangeFeatureGeo"
          size="small"
          @click.stop="handleChangeFeatureGeo"
          >{{ form.layerType === 10 ? '变更坐标' : '变更范围' }}</el-button
        >
        <el-button
          v-show="isChangeFeatureGeo"
          size="small"
          type="warning"
          @click.stop="resetGeo"
          >取消变更</el-button
        >
      </div>
    </el-row>
    <!-- 信息表单 -->
    <div class="collapse-container">
      <el-scrollbar>
        <el-collapse v-model="activeNames" class="mg-t-10">
          <el-collapse-item title="基本信息" name="1">
            <el-form
              ref="formRef"
              :model="form"
              label-width="120px"
              label-position="left"
              size="small"
              :rules="rules"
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
                      multiple
                      :on-success="
                        (res, uploadFile) =>
                          handleAvatarSuccess(res, uploadFile, e.joinColName)
                      "
                      :before-upload="beforeAvatarUpload"
                    >
                      <div
                        v-for="(file, i) in handleGetAttachments(e.joinColName)"
                        :key="i"
                        @click.stop
                      >
                        <el-image
                          :src="fileUrl + file"
                          class="avatar"
                          :preview-src-list="[fileUrl + file]"
                        />
                        <el-icon
                          v-if="e.isReadOnly === 0"
                          class="delete-icon"
                          @click.stop="handleDeleteAttachment(e.joinColName, i)"
                          ><Delete
                        /></el-icon>
                      </div>
                      <div v-if="e.isReadOnly === 0" class="uploader-icon-box">
                        <el-icon class="uploader-icon"><Plus /></el-icon>
                      </div>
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
          <template v-if="isReport === 1">
            <el-collapse-item title="人口与客流" name="2">
              <PopulationPassengerFlowSimpleAnalysis
                v-if="form.Def1"
                :location="form.Location"
              />
            </el-collapse-item>
            <el-collapse-item title="商圈" name="3">
              <BusinessDistrictSimpleAnalysis
                v-if="form.Def1"
                :lat="form.Latitude"
                :lng="form.Longitude"
                :location="form.Location"
                :adcode="form.Def1"
              />
            </el-collapse-item>
            <el-collapse-item title="交通" name="4">
              <TrafficSimpleAnalysis
                v-if="form.Def1"
                :location="form.Location"
              />
            </el-collapse-item>
            <el-collapse-item title="竞品" name="5">
              <CompetitiveSimpleAnalysis
                v-if="form.Def1"
                :location="form.Location"
                :cus-no="userInfo.cusNo"
              />
            </el-collapse-item>
          </template>
        </el-collapse>
      </el-scrollbar>
    </div>
    <el-dialog
      v-model="dialogVisible"
      append-to-body
      title="请确认本次操作执行岗位"
      width="400px"
      :before-close="handleClose"
      style="width: 500px"
    >
      <el-form
        ref="positionFormRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        size="small"
      >
        <el-form-item label="选择操作岗位" prop="positionId">
          <el-select
            v-model="form.positionId"
            placeholder="请选择"
            style="width: 100%"
          >
            <el-option
              v-for="item in swPositions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="dialogVisible = false"
            >取消</el-button
          >
          <el-button
            size="small"
            type="primary"
            @click="handleSwPositionConfirm"
          >
            确认
          </el-button>
        </div>
      </template>
    </el-dialog>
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
    .el-form-item--small {
      margin-bottom: 10px;
    }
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
        flex-wrap: wrap;
        justify-content: flex-start !important;

        > div {
          width: 80px;
          height: 80px;
          border: 1px dashed #3d3d3d;
          border-radius: 6px;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          transition: var(--el-transition-duration-fast);
          margin-right: 10px;
          margin-bottom: 10px;
          display: flex;
          justify-content: center;
          align-items: center;

          &:hover {
            border: 2px dashed #409eff;
          }
        }

        > div:nth-last-child(2) {
          margin-right: 0;
        }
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
}
</style>
