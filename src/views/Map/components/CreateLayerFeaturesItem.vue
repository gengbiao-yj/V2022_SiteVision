<!-- 新增点位图层点位信息 -->
<script setup lang="ts">
/* eslint-disable */
import { getPointInfo, savePointInfo } from '@/apis/user';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import { UploadProps, FormInstance, ElMessage } from 'element-plus';
import { basicStore } from '@/pinia';
import { getRegeo } from '@/apis/amap';
import { isIframe } from '@/utils';
import { callTheExternalInterface } from '@/views/Map/ExternalCommunicationProcessing';

const userInfo = basicStore.getUserInfo();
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
    layerId.value = props.feature.properties.layerId;
    handleGetPointInfo();
  }
);

const _isIframe = ref<boolean>(isIframe());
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
const layerId = ref<number>(0); // 图层ID
const config = ref<any>({}); // 配置项
const form = ref<any>({}); // 表单数据
const rules = ref<any>({});
const formRef = ref<FormInstance>();
const positionFormRef = ref<FormInstance>();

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
      form.value.CreateUserId = userInfo.userId;
      const layerType = props.feature.properties.layerType;
      if (layerType === 30) {
        form.value.Location = props.feature.geometry.coordinates;
      }
      if (props.feature.properties.evaluationType === 1) {
        // 评估报告-等时圈类型、时间范围
        form.value.Def1 = props.feature.properties.isochronousType;
        form.value.Def2 = props.feature.properties.minutes;
      } else if (props.feature.properties.evaluationType === 2) {
        // 评估报告-缓冲区半径
        form.value.Def1 = props.feature.properties.radius + 'm';
      }
      if (!form.value.Address) {
        getRegeo(`${form.value.Longitude},${form.value.Latitude}`).then(
          (res: any) => {
            form.value.Address = res.regeocode.formatted_address;
          }
        );
      }
    }
  });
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
      }
    });
};
const handleSaveHttp = () => {
  form.value.ID = 0;
  form.value.id = 0;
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
      form.value = {};
      emit('submitSuccess', res.data);
      layerId.value = 0;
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

onUnmounted(() => {
  watcher();
});
</script>
<script lang="ts">
export default {
  name: 'CreateLayerFeaturesItem'
};
</script>

<template>
  <div class="info-container">
    <!-- 功能按钮组 -->
    <el-row>
      <el-button
        v-log-operation="{
          type: '图层标注信息录入',
          pageCode: 'MainMap',
          pageName: '主页面-图层标注',
          objectId: () => form.layerId
        }"
        size="small"
        type="primary"
        @click="handleSave"
        >保 存</el-button
      >
    </el-row>
    <!-- 信息表单 -->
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

  &::v-deep {
    .el-form {
      padding: 10px 10px 10px;
      margin-top: 10px;
      border-radius: 5px;
      background: #efefef9c;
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
