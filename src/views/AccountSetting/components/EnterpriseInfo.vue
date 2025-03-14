<!-- name: 企业信息 -->
<script setup lang="ts">
import { getCustInfo } from '@/apis/user';
import { storage } from '@/utils';

const info = ref<object>({
  cusName: '',
  statusName: '',
  busCodeName: '',
  ownBrandList: '',
  cusBrandList: ''
}); // 个人信息

const handleGetInfo = async () => {
  const { code, data } = await getCustInfo({
    cusNo: storage.getLocal('userInfo').value.cusNo
  });
  if (code === 200) {
    info.value = data;
  }
};
handleGetInfo();
</script>
<script lang="ts">
export default {
  name: 'EnterpriseInfo'
};
</script>

<template>
  <div class="info-box">
    <div class="title mg-b-15">
      <div class="left">
        <OfficeBuilding class="svg-14 mg-r-5" />
        <span class="ft-s-13 ft-w-6">企业信息</span>
      </div>
    </div>
    <div class="content">
      <el-form
        label-position="left"
        label-width="90px"
        :model="info"
        status-icon
      >
        <el-form-item label="公司名称：">
          <div class="tx-align-r w-100">{{ info.cusName }}</div>
        </el-form-item>
        <el-form-item label="状态：">
          <div class="tx-align-r w-100">{{ info.statusName }}</div>
        </el-form-item>
        <el-form-item label="行业：">
          <div class="tx-align-r w-100">{{ info.busCodeName }}</div>
        </el-form-item>
        <el-form-item label="自有品牌：">
          <div class="tx-align-r w-100">{{ info.ownBrandList }}</div>
        </el-form-item>
        <el-form-item label="关注品牌：">
          <div class="tx-align-r w-100">{{ info.cusBrandList }}</div>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<style scoped lang="scss">
.info-box {
  padding: 5px 8px;
  .title {
    @include box-size(100%, 35px);
    @include flex(row, space-between, center);
    border-bottom: 0.8px solid #dedede;

    > .left {
      @include flex(row, center, center);
    }
  }

  .footer {
    @include flex(row, flex-end, center);
    height: 45px;
  }
}

@media screen and (min-width: 100px) {
  .info-box {
    width: 80%;
  }
}

@media screen and (min-width: 1000px) {
  .info-box {
    width: 60%;
  }
}

@media screen and (min-width: 1500px) {
  .info-box {
    width: 40%;
  }
}
</style>
