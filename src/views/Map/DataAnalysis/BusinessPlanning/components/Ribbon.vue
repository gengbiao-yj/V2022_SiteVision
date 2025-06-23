<script setup lang="ts">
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
const _colorList = computed(() => props.colorList);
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
        v-for="k in _number"
        :key="k"
        class="ribbon-row_item"
        :style="{
          '--color': e.def1.replace(')', `, ${(1 / _number) * k})`)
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
      height: 6px;
      background-color: var(--color);

      &:first-child {
        border-top-left-radius: 3px;
        border-bottom-left-radius: 3px;
      }
      &:last-child {
        border-top-right-radius: 3px;
        border-bottom-right-radius: 3px;
      }
    }
  }
}
</style>
