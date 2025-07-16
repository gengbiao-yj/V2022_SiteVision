<!-- name: 企业信息 -->
<script setup lang="ts">
import {
  getCategoryListByCode,
  getBrandList,
  getCustInfo,
  saveCustomerInfo
} from '@/apis/user';
import { storage } from '@/utils';
import { ElMessage } from 'element-plus';
import { basicStore } from '@/pinia';

const info = ref<any>({
  cusName: '',
  statusName: '',
  busCodeName: '',
  ownBrandList: '',
  ownBrand: [],
  cusBrandList: '',
  cusBrand: []
}); // 个人信息
const brandList = ref<Array<any>>([]); // 品牌下拉项
const busCodeList = ref<DictionaryItem[]>([]);
const userInfo = basicStore.getUserInfo();

const handleGetInfo = async () => {
  const { code, data } = await getCustInfo({
    cusNo: storage.getLocal('userInfo').value.cusNo
  });
  if (code === 200) {
    info.value = data;
    info.value.ownBrand = data.ownBrandList ? data.ownBrandList.split(',') : [];
    info.value.cusBrand = data.cusBrandList ? data.cusBrandList.split(',') : [];
  }
};

const handleGetBrandList = () => {
  getBrandList({
    industryCode: info.value.busCode
  }).then(e => {
    if (e.code === 200) {
      brandList.value = e.data;
    }
  });
};

handleGetInfo().then(() => {
  handleGetBrandList();
});
getCategoryListByCode().then(res => {
  if (res.code === 200) {
    busCodeList.value = res.data;
  }
});

const handleSave = () => {
  info.value.cusBrandList = info.value.cusBrand.join(',');
  info.value.ownBrandList = info.value.ownBrand.join(',');
  saveCustomerInfo(info.value).then(res => {
    if (res.code === 200) {
      ElMessage({
        type: 'success',
        message: '保存成功！'
      });
    }
  });
};
</script>
<script lang="ts">
export default {
  name: 'EnterpriseInfo'
};
</script>

<template>
  <div class="info-box">
    <div class="content">
      <el-form
        label-position="left"
        label-width="90px"
        :model="info"
        status-icon
      >
        <el-form-item label="公司名称：">
          <el-input
            v-model="info.cusName"
            :disabled="userInfo.isManageAccount !== 1"
            style="margin-left: auto; width: 300px"
            size="small"
          />
        </el-form-item>
        <el-form-item label="行业：">
          <el-select
            v-model="info.busCode"
            :disabled="userInfo.isManageAccount !== 1"
            clearable
            filterable
            style="margin-left: auto; width: 300px"
            size="small"
            @change="handleGetBrandList"
          >
            <el-option
              v-for="(e, i) in busCodeList"
              :key="i"
              :label="e.name"
              :value="e.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="自有品牌：">
          <el-select
            v-model="info.ownBrand"
            :disabled="userInfo.isManageAccount !== 1"
            clearable
            filterable
            multiple
            style="margin-left: auto; width: 300px"
            size="small"
          >
            <el-option
              v-for="(e, i) in brandList"
              :key="i"
              :label="e.cnName"
              :value="e.brandCode"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="关注品牌：">
          <el-select
            v-model="info.cusBrand"
            :disabled="userInfo.isManageAccount !== 1"
            clearable
            filterable
            multiple
            style="margin-left: auto; width: 300px"
            size="small"
          >
            <el-option
              v-for="(e, i) in brandList"
              :key="i"
              :label="e.cnName"
              :value="e.brandCode"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态：">
          <div class="tx-align-r w-100">
            {{ info.statusName
            }}{{
              info.becomeDueDate
                ? '（到期时间：' + info.becomeDueDate + '）'
                : ''
            }}
          </div>
        </el-form-item>
      </el-form>
      <div style="display: flex; justify-content: flex-end; margin-top: 30px">
        <el-button size="small" type="primary" @click="handleSave"
          >保存</el-button
        >
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.info-box {
  padding: 5px 8px;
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
