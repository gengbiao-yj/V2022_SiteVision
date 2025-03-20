<script setup lang="ts">
import { handleGetSiteDetail } from '@/apis/user';
import { basicStore } from '@/pinia';
const userInfo = basicStore.getUserInfo();

const props = defineProps({
  feature: {
    type: Object,
    required: true
  }
});
const watcher = watch(
  () => props.feature,
  (val: any) => {
    id.value = val.properties.id;
    handleGetPointInfo();
  }
);

const id = ref<number>(0); // 数据Id用于查询
const info = ref<any>({});

// 查询点位信息
const handleGetPointInfo = () => {
  const coordinates = props.feature.geometry.coordinates;
  handleGetSiteDetail({
    cusNo: userInfo.cusNo,
    siteId: id.value,
    longitude: coordinates[0],
    latitude: coordinates[1]
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      info.value = data.site;
    }
  });
};

onUnmounted(() => {
  watcher();
});
</script>
<script lang="ts">
export default {
  name: 'InfoPointLayerItem'
};
</script>

<template>
  <div class="info-container">
    <el-row>
      <el-button size="small">编辑</el-button>
      <el-button size="small">保存</el-button>
    </el-row>
    <el-form
      :model="info"
      label-width="120px"
      label-position="left"
      size="small"
    >
      <el-row>
        <el-col :span="24">
          <el-form-item label="名称：">
            <el-input v-model="info.siteName" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="编号：">
            <el-input v-model="info.siteCode" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="品牌:">
            <el-input v-model="info.brand" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="渠道类型:">
            <el-input v-model="info.channelType" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="铺位有效期:">
            <el-input v-model="info.storeValidityPeriod" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="楼层:">
            <el-input v-model="info.floor" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="创建人:">
            <el-input v-model="info.creator" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="省份:">
            <el-input v-model="info.provinceName" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="城市:">
            <el-input v-model="info.cityName" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="区县:">
            <el-input v-model="info.districtName" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="详细地址:">
            <el-input v-model="info.address" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="备注:">
            <el-input v-model="info.remark" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="经度:">
            <el-input v-model="info.longitude" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="纬度:">
            <el-input v-model="info.latitude" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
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
}
</style>
