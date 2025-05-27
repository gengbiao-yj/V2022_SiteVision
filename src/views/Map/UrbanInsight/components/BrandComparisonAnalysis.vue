<script setup lang="ts">
import SvDrawer from '@comps/PublicGlobal/SvDrawer.vue';
import SvSegmented from '@/views/Map/UrbanInsight/components/SvSegmented.vue';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import BrandFilter from '@/views/Map/UrbanInsight/components/BrandFilter.vue';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
});
const emits = defineEmits(['update:visible']);
const _visible = computed({
  get: () => props.visible,
  set: val => {
    emits('update:visible', val);
  }
});
const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL.split('.cn/');
const fileUrl = `${baseURLArr[0]}.cn/`;
const brandFilterVisible = ref(false);

const location = ref('全国');
</script>
<script lang="ts">
export default {
  name: 'BrandComparisonAnalysis'
};
</script>

<template>
  <SvDrawer
    v-model="_visible"
    title="品牌分析结果"
    style="padding-right: 0; padding-left: 0"
    :width="450"
  >
    <div class="sub-menu">
      <svg class="icon svg-20" aria-hidden="true" style="color: #f5a623">
        <use href="#local-two"></use>
      </svg>
      <span>{{ location }}</span>
      <el-button
        type="primary"
        style="margin-left: auto"
        size="small"
        icon="Plus"
        @click="brandFilterVisible = true"
        >添加品牌</el-button
      >
      <el-button type="primary" size="small" icon="Reading">展开对比</el-button>
      <el-button type="primary" size="small" icon="Download">导出</el-button>
    </div>
    <SvSegmented style="width: 430px">
      <el-button class="brand-button"
        ><el-image
          :src="fileUrl + '/staticfile/icon/1745198011807.png'"
          style="width: 25px; height: 25px"
        />肯德基</el-button
      >
      <el-button class="brand-button"
        ><el-image
          :src="fileUrl + '/staticfile/icon/mcd.png'"
          style="width: 25px; height: 25px"
        />麦当劳</el-button
      >
      <el-button class="brand-button"
        ><el-image
          :src="fileUrl + '/staticfile/icon/burgerking.png'"
          style="width: 25px; height: 25px"
        />汉堡王</el-button
      >
      <el-button class="brand-button"
        ><el-image
          :src="fileUrl + '/staticfile/icon/1745198011807.png'"
          style="width: 25px; height: 25px"
        />肯德基</el-button
      >
      <el-button class="brand-button"
        ><el-image
          :src="fileUrl + '/staticfile/icon/mcd.png'"
          style="width: 25px; height: 25px"
        />麦当劳</el-button
      >
      <el-button class="brand-button"
        ><el-image
          :src="fileUrl + '/staticfile/icon/burgerking.png'"
          style="width: 25px; height: 25px"
        />汉堡王</el-button
      >
    </SvSegmented>
  </SvDrawer>
  <BrandFilter v-model:visible="brandFilterVisible" />
</template>

<style scoped lang="scss">
.sub-menu {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  margin: 0 -10px 10px -10px;
  height: 40px;
  padding: 0 15px;
  //border-bottom: 1px solid #cccccc;
  // 底部阴影
  box-shadow: 0px 4px 12px 0px rgba(0, 0, 0, 0.1);

  > span {
    font-size: 14px;
    margin-left: 5px;
  }
}

.brand-button {
  margin: 0 !important;
  border-top: none !important;
  border-bottom: none !important;
  border-radius: 0 !important;
}
</style>
