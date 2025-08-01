<!-- 右侧弹出模态框，默认无蒙层 -->
<script setup lang="ts">
import { basicStore } from '@/pinia';

const props = defineProps({
  title: {
    type: String,
    default: '分析报告'
  },
  modelValue: {
    type: Boolean,
    require: true
  },
  width: {
    type: Number,
    default: 380
  }
});

const emits = defineEmits(['update:modelValue']);

const systemSettings = ref(basicStore.systemParams);
const show = ref(props.modelValue);
watch(
  () => props.modelValue,
  (val: boolean) => (show.value = val)
);
const arg = [0, props.width, 0];

const changeShow = () => {
  show.value = !show.value;
  emits('update:modelValue', show.value);
};
</script>
<template>
  <teleport to="body">
    <div
      v-collapseW:[arg]="show"
      class="content-aside"
      :class="{ 'aside-collapse': !show }"
      :style="{
        '--offset-top': systemSettings.layoutType === 'EasyMap' ? '0px' : '90px'
      }"
    >
      <div class="content-title">
        <span>{{ props.title }}</span>
        <el-icon @click="changeShow"><Close /></el-icon>
      </div>
      <slot name="default"></slot>
    </div>
  </teleport>
</template>

<script lang="ts">
export default {
  name: 'SvDrawer'
};
</script>

<style scoped lang="scss">
.content-aside {
  height: calc(100vh - var(--offset-top));
  position: fixed;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.85);
  z-index: 100;
  //box-shadow: 0px 12px 32px 4px rgba(0, 0, 0, 0.12),
  //  0px 8px 20px rgba(0, 0, 0, 0.2);
  padding: 10px;
  border-top-left-radius: 8px;
  border-bottom-left-radius: 8px;
  overflow: hidden;

  > .content-title {
    @include flex(row, space-between, center);
    font-size: 18px;
    font-weight: bolder;
    color: #666666;
    height: 30px;
    line-height: 20px;
    border-bottom: 1px solid #cccccc;
    padding-bottom: 5px;

    > i {
      cursor: pointer;
    }
  }
}

.aside-collapse {
  padding: 0 !important;
}
</style>
