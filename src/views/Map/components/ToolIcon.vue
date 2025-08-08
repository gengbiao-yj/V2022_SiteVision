<script lang="ts" setup>
import { Ref } from 'vue';
// 定义事件
const emits = defineEmits(['toolClick']);
// 定义传参
const props = defineProps({
  tooltip: {
    type: String,
    require: true
  },
  svg: {
    type: String,
    require: true
  },
  top: {
    type: Number
  },
  bottom: {
    type: Number
  },
  position: {
    default: 'left',
    validator(value: string) {
      return ['left', 'right'].includes(value);
    }
  },
  posSideDistance: {
    type: String,
    default: '10px'
  },
  checked: {
    type: Boolean,
    default: false
  }
});
// 抛出组件数据
const showStyleBox = ref(false);
// 弹窗打开、关闭
const toolItemBtn = ref() as Ref<HTMLDivElement>;
const clickIcon = () => {
  emits('toolClick');
};
const _checked = computed(() => props.checked);

onMounted(() => {
  if (props.position === 'left') {
    toolItemBtn.value.style.left = props.posSideDistance;
  } else if (props.position === 'right') {
    toolItemBtn.value.style.right = props.posSideDistance;
  } else if (props.position !== 'right' && props.position !== 'left') {
    toolItemBtn.value.style.left = props.posSideDistance;
  }

  watch([() => props.top, () => props.bottom], val => {
    if (val[0] && !val[1]) {
      toolItemBtn.value.style.top = `${props.top}px`;
    } else if (val[1] && !val[0]) {
      toolItemBtn.value.style.bottom = `${props.bottom}px`;
    } else {
      toolItemBtn.value.style.bottom = `100px`;
    }
  });

  const ti = setTimeout(() => {
    showStyleBox.value = true;
    clearTimeout(ti);
  }, 500);
});
</script>
<script lang="ts">
export default {
  name: 'ToolIcon'
};
</script>

<template>
  <el-tooltip effect="dark" :content="props.tooltip" placement="right-start">
    <div
      v-show="showStyleBox"
      ref="toolItemBtn"
      class="tool-item-btn cur-pointer"
      :class="{ 'menu-checked': _checked }"
      @click.stop="clickIcon"
    >
      <svg class="icon svg-20" aria-hidden="true">
        <use :href="props.svg"></use>
      </svg>
    </div>
  </el-tooltip>
</template>

<style lang="scss" scoped>
@import 'style';

.menu-checked {
  background-color: #fff !important;
  color: var(--primary-color) !important;
}
</style>
