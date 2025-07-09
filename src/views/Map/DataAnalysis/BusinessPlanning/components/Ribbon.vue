<script setup lang="ts">
import { generateColorBand } from '@/utils';

const props = defineProps({
  colorList: {
    type: Array,
    required: true
  },
  number: {
    type: String,
    required: true
  }
});

const emits = defineEmits(['change']);

const _number = computed(() => parseInt(props.number));
const _colorList = computed(() => {
  return props.colorList.map((e: any) => {
    const color = e.def1;
    const colors = generateColorBand(color, _number.value, {
      hueRange: e.def2,
      satChange: e.def3,
      lumChange: e.def4,
      alphaRange: [
        // 1 / _number.value <= 0.2 ? 0.5 : 1 / _number.value,
        0.3, 1
      ]
    });
    return {
      ...e,
      colors
    };
  });
});
</script>
<script lang="ts">
export default {
  name: 'RibbonList'
};
</script>

<template>
  <div class="ribbon-container">
    <div
      v-for="(e, i) in _colorList"
      :key="i"
      class="ribbon-row"
      @click="emits('change', e)"
    >
      <div
        v-for="k in e.colors"
        :key="k"
        class="ribbon-row_item"
        :style="{
          '--color': k
        }"
      ></div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ribbon-container {
  padding: 10px;

  .ribbon-row {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    height: 22px;
    cursor: pointer;

    &:hover {
      background-color: #f3f3f3;
    }

    .ribbon-row_item {
      flex: 1;
      height: 8px;
      background-color: var(--color);

      &:first-child {
        border-top-left-radius: 4px;
        border-bottom-left-radius: 4px;
      }
      &:last-child {
        border-top-right-radius: 4px;
        border-bottom-right-radius: 4px;
      }
    }
  }
}
</style>
