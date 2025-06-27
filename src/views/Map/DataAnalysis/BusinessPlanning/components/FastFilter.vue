<!-- 快速过滤 -->
<script setup lang="ts">
type IndicatorItem = {
  code: string;
  name: string;
  configIndicator: string;
  total: number;
};
const props = defineProps({
  indicator: {
    type: Array,
    required: true
  },
  isGlobalIndicator: {
    type: Number,
    required: true
  }
});

const advancedFilterList = ref<
  Array<{
    checked: boolean;
    name: string;
    list: IndicatorAdvanceFilterItem[];
  }>
>([]);

watch(
  () => props.indicator,
  (val: IndicatorItem[]) => {
    advancedFilterList.value = [];
    val.forEach(e => {
      const item: IndicatorAdvanceFilterItem = {
        field: e.code,
        operator: '>=',
        value: 0,
        connectionMethod: 'AND',
        groupCode: 1,
        max:
          props.isGlobalIndicator === 1
            ? parseFloat(e.configIndicator)
            : e.total, // configIndicator
        total: e.total,
        configIndicator: parseFloat(e.configIndicator)
      };
      const list = [];
      list.push(JSON.parse(JSON.stringify(item)));
      item.operator = '<=';
      item.value = item.max || 10;
      list.push(JSON.parse(JSON.stringify(item)));
      advancedFilterList.value.push({
        checked: true,
        name: e.name,
        list
      });
    });
  }
);

watch(
  () => props.isGlobalIndicator,
  (val: number) => {
    advancedFilterList.value.forEach(e => {
      Array.isArray(e.list) &&
        e.list.forEach((item, i) => {
          item.max = val === 1 ? item.configIndicator : item.total;
          // i 是奇数
          if (i % 2 === 1 && item.max) {
            item.value = item.max;
          } else {
            item.value = 0;
          }
        });
    });
  }
);

// 获取数据
const handleGetData = () => {
  const list = advancedFilterList.value
    .filter(a => a.checked)
    .map(e => e.list)
    .flat();
  return JSON.parse(JSON.stringify(list));
};

defineExpose({
  reset() {
    advancedFilterList.value = [];
  },
  getData: handleGetData
});
</script>
<script lang="ts">
export default {
  name: 'FastFilter'
};
</script>

<template>
  <div class="fast-filter">
    <template v-if="advancedFilterList.length > 0">
      <div
        v-for="(item, i) in advancedFilterList"
        :key="i"
        class="fast-filter-group"
      >
        <div class="fast-filter-group_header">
          <el-checkbox v-model="item.checked" style="height: 26px">{{
            item.name
          }}</el-checkbox>
          <span>数据范围</span>
        </div>
        <div class="fast-filter-group_item">
          <el-input
            v-model="item.list[0].value"
            size="small"
            type="number"
            style="width: 70px"
            :min="0"
            :max="item.list[0].max"
            placeholder=" "
          />
          <el-slider
            :model-value="[item.list[0].value, item.list[1].value]"
            size="small"
            range
            :min="0"
            :max="item.list[0].max"
            style="width: calc(100% - 155px)"
            @update:model-value="
              val => {
                item.list[0].value = val[0];
                item.list[1].value = val[1];
              }
            "
          />
          <el-input
            v-model="item.list[1].value"
            size="small"
            type="number"
            style="width: 85px"
            :min="0"
            :max="item.list[0].max"
            placeholder=" "
          />
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss">
.fast-filter {
  .fast-filter-group {
    width: 100%;
    padding: 10px;
    background-color: #ecf5f5;
    border-radius: 5px;
    border: 1px solid #e1e5e5;
    margin-bottom: 10px;

    .fast-filter-group_header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .fast-filter-group_item {
      @include flex(row, flex-start, center);
      width: 100%;
      padding: 2px 5px;
      border-radius: 4px;
      border: 1px solid #ececec;
      background-color: #fff;
    }
  }

  &::v-deep {
    .el-slider {
      border: 1px solid #dcdfe6;
      padding: 0 10px;
      border-radius: 3px;
    }

    .el-slider__button {
      width: 15px !important;
      height: 15px !important;
    }

    .el-slider__marks {
      > div:nth-child(1) {
        left: 5% !important;
      }

      > div:nth-child(2) {
        left: 95% !important;
      }
    }
  }
}
</style>
