<!-- 指标列表 -->
<script setup lang="ts">
import EditIndicator from '@/views/EnterpriseSettings/components/EditIndicator.vue';
import { basicStore } from '@/pinia';

const props = defineProps({
  business: {
    type: String,
    default: ''
  }
});
const emits = defineEmits(['confirm']);

const _businessData = computed(() => props.business);
const show = ref(false);
const editRow = ref<any>({});
const userInfo = basicStore.getUserInfo();
const handleAdd = () => {
  if (_businessData.value) {
    editRow.value = {
      name: '',
      cusNo: userInfo.cusNo || '',
      createDate: '',
      creator: userInfo.userName,
      businessData: _businessData.value,
      indicatorCode: '',
      codeList: [],
      weightList: [], // 权重列表
      id: 0
    };
    show.value = true;
  } else {
    ElMessage.warning('请先行选择商圈数据！');
  }
};

const handleConfirm = (data: any) => {
  emits('confirm', data);
  show.value = false;
};
</script>
<script lang="ts">
export default {
  name: 'CreateIndicator'
};
</script>
<template>
  <div class="add-indicator" @click="handleAdd">创建指标</div>
  <EditIndicator
    v-model:show="show"
    :data="editRow"
    :business-data="_businessData"
    @confirm="handleConfirm"
  />
</template>

<style scoped lang="scss">
.add-indicator {
  height: 40px;
  margin: 5px;
  padding: 10px 0;
  text-align: center;
  line-height: 20px;
  border: 1px dashed #c2c2c2;
  border-radius: 4px;

  &:hover {
    cursor: pointer;
    background-color: #f1f1f1;
    border-color: var(--color-primary);
  }
}
</style>
