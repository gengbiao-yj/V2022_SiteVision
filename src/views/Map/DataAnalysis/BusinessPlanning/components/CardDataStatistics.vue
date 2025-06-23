<script setup lang="ts">
const props = defineProps({
  data: {
    type: Array,
    required: true
  }
});

const total = ref(0); // 推荐总数
const maxScore = ref(0); // 最高分
const avgScore = ref(0); // 平均分
const minScore = ref(0); // 最低分

watch(
  () => props.data,
  data => {
    total.value = data.length;
    maxScore.value = Math.max(...data.map(item => item.sumScore));
    avgScore.value = (
      data.reduce((acc, item) => acc + item.sumScore, 0) / data.length
    ).toFixed(2);
    minScore.value = Math.min(...data.map(item => item.sumScore));
  }
);
</script>
<script lang="ts">
export default {
  name: 'CardDataStatistics'
};
</script>

<template>
  <el-card style="max-width: 480px; margin-top: 10px">
    <template #header>
      <div>
        <span>数据统计</span>
      </div>
    </template>
    <div class="statistics-container">
      <div>
        <span>{{ total }}</span
        ><span>推荐总数</span>
      </div>
      <div>
        <span>{{ maxScore }}</span
        ><span>最高分</span>
      </div>
      <div>
        <span>{{ minScore }}</span
        ><span>最低分</span>
      </div>
      <div>
        <span>{{ avgScore }}</span
        ><span>平均分</span>
      </div>
    </div>
  </el-card>
</template>

<style scoped lang="scss">
.statistics-container {
  @include flex(row, flex-start, center);

  > div {
    width: 25%;
    @include flex(column, flex-start, center);
    font-size: 15px;
    color: #a8a8a8;

    > span:first-child {
      font-size: 18px;
      color: #333;
      font-weight: 600;
      margin-bottom: 15px;
    }
  }
}
</style>
