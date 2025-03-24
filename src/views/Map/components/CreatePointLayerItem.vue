<!-- 新增点位图层点位信息 -->
<script setup lang="ts">
import { getPointInfo, savePointInfo, getLegendList } from '@/apis/user';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import type { UploadProps, FormInstance } from 'element-plus';
import { basicStore } from '@/pinia';
import { getRegeo } from '@/apis/amap';

const props = defineProps({
  feature: {
    type: Object,
    required: true
  }
});
const emit = defineEmits(['submitSuccess']);
const watcher = watch(
  () => props.feature,
  (val: any) => {
    form.value = {};
    active.value = 1;
    layerId.value = 0;
    handleGetLegendList();
  }
);

const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL?.split('.cn/') as string[];
const fileUrl = `${baseURLArr[0]}.cn/`;
const layerId = ref<number>(0); // 图层ID
const config = ref<any>({}); // 配置项
const form = ref<any>({}); // 表单数据
const active = ref<number>(1);
const userInfo = basicStore.getUserInfo();
const groupLayerList = ref<any>([]); // 群组图层信息树
const rules = ref<any>({});
const formRef = ref<FormInstance>();

// 获取图层信息
const handleGetLegendList = () => {
  getLegendList({
    cusNo: userInfo.cusNo || ''
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      groupLayerList.value = data
        .filter(
          (d: any) => Array.isArray(d.layerList) && d.layerList.length > 0
        )
        .map((e: any) => {
          e.layerList = e.layerList.filter(
            (f: any) => f.layerType === 10 && f.isSystemData === 0
          ); // 点位图层且是非系统数据的图层（自定义标注）
          return e;
        });
    }
  });
};

// 查询点位信息
const handleGetPointInfo = () => {
  getPointInfo({
    pointId: 0,
    layerId: layerId.value
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      config.value = data.config.filter((e: any) => e.joinColName !== 'status');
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
      form.value.longtitude = props.feature.geometry.coordinates[0];
      form.value.latitude = props.feature.geometry.coordinates[1];
      form.value.createDate = new Date().toLocaleString();
      form.value.creator = userInfo.userName;
      if (!form.value.address) {
        getRegeo(`${form.value.longtitude},${form.value.latitude}`).then(
          (res: any) => {
            form.value.address = res.regeocode.formatted_address;
          }
        );
      }
    }
  });
};

// 下一步操作
const handleNextStep = () => {
  active.value = 2;
  handleGetPointInfo();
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
        form.value.id = 0;
        savePointInfo(form.value).then(res => {
          if (res.code === 200) {
            ElMessage.success('保存成功！');
            form.value = {};
            active.value = 1;
            emit('submitSuccess', res.data);
            layerId.value = 0;
          }
        });
      }
    });
};

onUnmounted(() => {
  watcher();
});
</script>
<script lang="ts">
export default {
  name: 'CreatePointLayerItem'
};
</script>

<template>
  <div class="info-container">
    <el-steps :active="active" align-center style="width: 425px">
      <el-step title="选择图层" />
      <el-step title="录入信息" />
    </el-steps>
    <!-- 图层选择 -->
    <div v-show="active === 1" class="layer-select-container">
      <div v-for="(e, i) in groupLayerList" :key="i">
        <h4>{{ e.groupName }}</h4>
        <div>
          <div
            v-for="(f, j) in e.layerList"
            :key="j"
            :class="{ 'layer-selected': f.id === layerId }"
            @click="layerId = f.id"
          >
            <el-image
              :src="fileUrl + f.icon"
              style="width: 60px"
              fit="contain"
            />
            <span>{{ f.layerName }}</span>
          </div>
        </div>
      </div>
    </div>
    <!-- 信息表单 -->
    <el-form
      v-show="active === 2"
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="120px"
      label-position="left"
      size="small"
      style="margin-bottom: 40px"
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
              :action="`${baseURL}/layers/uploadIcon`"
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
    <!-- 功能按钮组 -->
    <el-row class="btn-row">
      <el-button v-show="active === 1" size="small" @click="handleNextStep"
        >下一步</el-button
      >
      <el-button v-show="active === 2" size="small" @click="active = 1"
        >上一步</el-button
      >
      <el-button
        size="small"
        type="primary"
        :disabled="active === 1"
        @click="handleSave"
        >提 交</el-button
      >
    </el-row>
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

  .btn-row {
    position: absolute;
    bottom: 15px;
    width: 100%;
    display: flex;
    justify-content: center;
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
