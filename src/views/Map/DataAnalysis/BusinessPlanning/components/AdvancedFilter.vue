<!-- 高级过滤 -->
<script setup lang="ts">
const props = defineProps({
  indicator: {
    type: Array,
    required: true
  }
});

const advancedFilterList = ref<Array<Array<IndicatorAdvanceFilterItem>>>([[]]);

const _indicator = computed(() => {
  return props.indicator;
});

// 组里添加条件
const handleAddItem = (item: IndicatorAdvanceFilterItem[]) => {
  item.push({
    field: '',
    operator: '',
    value: '',
    connectionMethod: 'AND',
    groupCode: 0
  });
};

// 组里修改连接方式
const handleChangeConnectionMethod = (
  item: IndicatorAdvanceFilterItem[],
  val: boolean
) => {
  console.log(val);
  item.forEach(e => {
    e.connectionMethod = val ? 'AND' : 'OR';
  });
};

// 获取数据
const handleGetData = () => {
  // 二维数组变一维数组
  advancedFilterList.value.forEach(
    (item: IndicatorAdvanceFilterItem[], i: number) => {
      item.forEach((e: IndicatorAdvanceFilterItem) => {
        e.groupCode = i;
      });
    }
  );
  const list = advancedFilterList.value.flat();
  return JSON.parse(JSON.stringify(list));
};

defineExpose({
  reset() {
    advancedFilterList.value = [[]];
  },
  getData: handleGetData
});
</script>
<script lang="ts">
export default {
  name: 'AdvancedFilter'
};
</script>

<template>
  <div class="advanced-filter">
    <div
      v-for="(item, i) in advancedFilterList"
      :key="i"
      class="advanced-filter-group"
    >
      <div class="advanced-filter-content">
        <div class="advanced-filter-group_header">
          <el-button-group size="small">
            <el-button
              :disabled="i <= 0"
              icon="Delete"
              type="danger"
              style="z-index: 2"
              @click="advancedFilterList.splice(i, 1)"
            ></el-button>
            <!--            <el-button type="primary">AND</el-button>-->
            <!--          <el-button type="info">OR</el-button>-->
          </el-button-group>
          <el-button-group size="small" style="margin-left: auto">
            <el-button type="primary" icon="Plus" @click="handleAddItem(item)"
              >添加条件</el-button
            >
            <el-button
              type="primary"
              icon="FolderAdd"
              @click="advancedFilterList.push([])"
              >添加组</el-button
            >
          </el-button-group>
        </div>
        <div v-for="(j, k) in item" :key="k" class="advanced-filter-group_item">
          <el-select
            v-model="j.field"
            size="small"
            style="width: 33%"
            clearable
          >
            <el-option
              v-for="(e, f) in _indicator"
              :key="f"
              :label="e.name"
              :value="e.code"
            />
          </el-select>
          <el-select
            v-model="j.operator"
            size="small"
            style="width: 21%; margin: 0 5px 0 5px"
            clearable
            placeholder="符号"
          >
            <el-option label="=" value="=" />
            <el-option label="<" value="<" />
            <el-option label=">" value=">" />
            <el-option label="<=" value="<=" />
            <el-option label=">=" value=">=" />
          </el-select>
          <el-input
            v-model="j.value"
            size="small"
            type="number"
            style="width: 28%"
          />
          <el-button
            text
            icon="Delete"
            type="danger"
            style="padding: 0 5px; margin-left: 10px"
            @click="item.splice(k, 1)"
          />
        </div>
      </div>
      <div class="advanced-filter-group_operator">
        <span></span>
        <el-switch
          :model-value="item.every(e => e.connectionMethod === 'AND')"
          inline-prompt
          active-text="AND"
          inactive-text="OR"
          width="50px"
          style="
            height: 20px;
            --el-switch-on-color: #13ce66;
            --el-switch-off-color: #ff4949;
          "
          @update:model-value="val => handleChangeConnectionMethod(item, val)"
        />
        <span></span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.advanced-filter {
  .advanced-filter-group {
    width: 100%;

    .advanced-filter-content {
      width: 100%;
      padding: 10px;
      background-color: #ecf5f5;
      border-radius: 5px;
      border: 1px solid #e1e5e5;

      .advanced-filter-group_header {
        display: flex;
        justify-content: flex-start;
        align-items: center;
      }

      .advanced-filter-group_item {
        width: calc(100% - 10px);
        margin-left: 10px;
        padding: 2px 5px;
        margin-top: 10px;
        border-radius: 4px;
        border: 1px solid #ececec;
        background-color: #fff;
        position: relative;

        &::after {
          content: '';
          display: block;
          width: 8px;
          height: 1px;
          background-color: var(--primary-color);
          position: absolute;
          top: 50%;
          left: -8px;
        }

        &::before {
          content: '';
          display: block;
          height: 49px;
          width: 1px;
          background-color: var(--primary-color);
          position: absolute;
          top: -30px;
          left: -8px;
        }
      }
    }

    .advanced-filter-group_operator {
      @include flex(column, flex-start, center);
      > span {
        width: 1px;
        height: 15px;
        background-color: var(--primary-color);
      }
    }

    &:last-child {
      .advanced-filter-group_operator {
        display: none;
      }
    }
  }
}
</style>
