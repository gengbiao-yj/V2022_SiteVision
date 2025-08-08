<script lang="ts" setup>
import { Ref } from 'vue';
// 定义事件
const emits = defineEmits(['toolAccordion']);
// 定义传参
const props = defineProps({
  tooltip: {
    type: String,
    require: true
  },
  showHeader: {
    type: Boolean,
    default: () => true
  },
  title: {
    type: String,
    require: true
  },
  clickAway: {
    default: true,
    type: Boolean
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
  striangle: {
    default: 'left-bottom',
    validator(value: string) {
      return [
        'left-bottom',
        'left-top',
        'right-bottom',
        'right-top',
        'top-left',
        'top-right',
        'bottom-left',
        'bottom-right'
      ].includes(value);
    }
  },
  width: {
    type: String,
    default: '280px'
  }
});
// 抛出组件数据
const visibleStyleBox = ref(false); // 切换弹窗状态
const showStyleBox = ref(false);
defineExpose({
  visible: visibleStyleBox
});
// 弹窗打开、关闭
const mapStyleBox = ref() as Ref<HTMLDivElement>;
const toolItemBtn = ref() as Ref<HTMLDivElement>;
const openContentBox = () => {
  emits('toolAccordion');
  visibleStyleBox.value = !visibleStyleBox.value;
};
const closeStyleBox = () => {
  visibleStyleBox.value = false;
};
onMounted(() => {
  if (props.position === 'left') {
    mapStyleBox.value.style.left = '60px';
    toolItemBtn.value.style.left = '10px';
  } else if (props.position === 'right') {
    mapStyleBox.value.style.right = '60px';
    toolItemBtn.value.style.right = '10px';
  } else if (props.position !== 'right' && props.position !== 'left') {
    mapStyleBox.value.style.left = '60px';
    toolItemBtn.value.style.left = '10px';
  }
  watch([() => props.top, () => props.bottom], val => {
    if (val[0] && !val[1]) {
      mapStyleBox.value.style.top = `${props.top}px`;
      toolItemBtn.value.style.top = `${props.top}px`;
    } else if (val[1] && !val[0]) {
      mapStyleBox.value.style.bottom = `${props.bottom}px`;
      toolItemBtn.value.style.bottom = `${props.bottom}px`;
    } else {
      mapStyleBox.value.style.bottom = `100px`;
      toolItemBtn.value.style.bottom = `100px`;
    }
  });

  const ti = setTimeout(() => {
    showStyleBox.value = true;
    clearTimeout(ti);
  }, 500);
});
if (props.clickAway) {
  onMounted(() => {
    document.body.addEventListener('click', closeStyleBox);
  });
  onBeforeUnmount(() => {
    document.body.removeEventListener('click', closeStyleBox);
  });
}
</script>
<script lang="ts">
export default {
  name: 'ToolBox'
};
</script>

<template>
  <el-tooltip effect="dark" :content="props.tooltip" placement="right-start">
    <div
      v-show="showStyleBox"
      ref="toolItemBtn"
      class="tool-item-btn cur-pointer"
      @click.stop="openContentBox"
    >
      <svg class="icon svg-20" aria-hidden="true">
        <use :href="props.svg"></use>
      </svg>
    </div>
  </el-tooltip>
  <transition name="fromLeft">
    <div
      v-show="visibleStyleBox"
      ref="mapStyleBox"
      class="map-style-box"
      :class="[props.striangle]"
      :style="{ '--width': props.width }"
    >
      <header v-if="props.showHeader">
        <span>{{ props.title }}</span>
        <Close class="svg-18 cur-pointer" @click.stop="closeStyleBox" />
      </header>
      <main @click.stop>
        <slot :on-close="closeStyleBox"></slot>
      </main>
    </div>
  </transition>
</template>

<style lang="scss" scoped>
@import 'style';
.map-style-box {
  $bgc: hsla(0, 0%, 100%, 0.9);
  //@include box-size(var(--width), auto);
  min-width: var(--width);
  height: auto;
  @include pseudo-element-striangle(12px, $bgc);
  //position: absolute;
  position: fixed;
  background: $bgc;
  border-radius: 5px;
  padding: 0;
  box-shadow: 0px 0px 5px 2px #a6a6a6;
  z-index: 3;

  > header {
    @include flex(row, space-between, center);
    height: 40px;
    width: 100%;
    border-bottom: 1px #d3d3d3 solid;
    padding: 0 8px;
    > span {
      font-size: 14px;
      font-weight: 600;
      color: #8f8989;
    }
  }
  > main {
    padding: 0 8px;
  }
}
</style>
