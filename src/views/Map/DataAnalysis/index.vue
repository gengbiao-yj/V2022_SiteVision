<script setup lang="ts">
import UrbanInsight from '@/views/Map/DataAnalysis/UrbanInsight/Index.vue';
import BusinessPlanning from '@/views/Map/DataAnalysis/BusinessPlanning/Index.vue';
import { MapFlyTo } from '@/views/Map/utils';
import { basicStore } from '@/pinia';

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  }
});
const emits = defineEmits(['update:show']);

const _show = computed({
  get() {
    if (!props.show) {
      businessPlanningRef.value?.reset();
      urbanInsightRef.value?.reset();
      checked.value = '';
    }
    return props.show;
  },
  set(val) {
    emits('update:show', val);
  }
});
const urbanInsightRef = ref<InstanceType<typeof UrbanInsight>>();
const businessPlanningRef = ref<InstanceType<typeof BusinessPlanning>>();
type MenuType = 'UrbanInsight' | 'BusinessPlanning' | '';
const checked = ref<MenuType>('');

// 处理菜单切换
const handleChangeMenu = (menu: MenuType) => {
  checked.value = menu;
  if (menu === 'UrbanInsight') {
    urbanInsightRef.value?.init();
    businessPlanningRef.value?.reset();
  } else if (menu === 'BusinessPlanning') {
    const {
      centerLngLat: { lng, lat }
    } = basicStore.getLoactionData();
    MapFlyTo(12, [lng, lat]);
    businessPlanningRef.value?.init();
    urbanInsightRef.value?.reset();
  }
};
</script>
<script lang="ts">
export default {
  name: 'DataAnalysisMenu'
};
</script>

<template>
  <div v-show="_show" class="sub-menu">
    <!-- 城市洞察 -->
    <div
      class="sub-menu-item"
      :class="{ checked: checked === 'UrbanInsight' }"
      @click="handleChangeMenu('UrbanInsight')"
    >
      <svg class="icon svg-24" aria-hidden="true">
        <use href="#city-one"></use>
      </svg>
      <div>城市洞察</div>
    </div>
    <!-- 商圈规划 -->
    <div
      class="sub-menu-item"
      :class="{ checked: checked === 'BusinessPlanning' }"
      @click="handleChangeMenu('BusinessPlanning')"
    >
      <svg class="icon svg-24" aria-hidden="true">
        <use href="#map-distance-ha3fg393"></use>
      </svg>
      <div>商圈规划</div>
    </div>
  </div>
  <UrbanInsight ref="urbanInsightRef" />
  <BusinessPlanning
    ref="businessPlanningRef"
    :collapse="checked === 'BusinessPlanning'"
  />
</template>

<style scoped lang="scss">
.sub-menu {
  @include box-size(60px, 100vh);
  @include flex(column, flex-start, center);
  background-color: rgb(
    calc(var(--primary-color-r) * 2.5),
    calc(var(--primary-color-g) * 2.5),
    calc(var(--primary-color-b) * 2.5)
  );
  position: fixed;
  left: 50px;
  top: 0;
  padding: 20px 0;
  z-index: 2;

  .sub-menu-item {
    @include box-size(60px, 60px);
    @include flex(column, center, center);
    color: white;
    cursor: pointer;
    margin-bottom: 10px;
    font-size: 12px;

    > div {
      margin-top: 5px;
    }

    &:hover {
      background-color: rgb(
        calc(var(--primary-color-r) * 1.5),
        calc(var(--primary-color-g) * 1.5),
        calc(var(--primary-color-b) * 1.5)
      );
      border-left: 2px solid #0188e2;
    }

    &.checked {
      background-color: var(--primary-color);
      border-left: 2px solid #0188e2;
    }
  }
}
</style>
