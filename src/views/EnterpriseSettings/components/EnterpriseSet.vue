<script setup lang="ts">
import EnterpriseInfo from '@/views/EnterpriseSettings/components/EnterpriseInfo.vue';
import EnterpriseAccount from '@/views/EnterpriseSettings/components/EnterpriseAccount.vue';
const activeName = ref('0');
const isComponent = [EnterpriseInfo, EnterpriseAccount];
</script>
<script lang="ts">
export default {
  name: 'EnterpriseSet'
};
</script>

<template>
  <div class="enterprise-set-root">
    <div class="set-content">
      <el-tabs v-model="activeName">
        <el-tab-pane label="企业信息" name="0"> </el-tab-pane>
        <el-tab-pane label="账号管理" name="1"> </el-tab-pane>
      </el-tabs>
      <transition name="inOut" mode="out-in" appear>
        <component :is="isComponent[activeName]" />
      </transition>
    </div>
  </div>
</template>

<style scoped lang="scss">
.enterprise-set-root {
  @include box-size(100%, 100%);
  .set-content {
    padding: 8px 10px;
    background: white;
    border-radius: 6px;
    height: calc(100% - 45px);
  }
}
</style>
