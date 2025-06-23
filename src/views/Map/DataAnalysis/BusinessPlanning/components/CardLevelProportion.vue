<!-- 商圈等级占比 -->
<script setup lang="ts">
import echarts from '@/plugin/Echarts';

const props = defineProps({
  data: {
    type: Array,
    required: true
  },
  number: {
    type: Number,
    required: true
  },
  colorList: {
    type: Array,
    required: true
  }
});

const echartRef = ref<HTMLDivElement>();

watch(
  () => props.data,
  (val: any[]) => {
    const _list = [];
    const colors = [];
    for (let i = 1; i <= props.number; i++) {
      const num = val.filter(item => item.level === i).length;
      if (num === 0) {
        _list.push({
          name: `L${i}:${num} / 0%`,
          value: 0
        });
      } else {
        _list.push({
          name: `L${i}:${num} / ${(num / val.length).toFixed(2)}%`,
          value: num
        });
      }
      console.log(props.colorList);
      props.colorList[0] &&
        colors.push(
          props.colorList[0].def1.replace(
            ')',
            `, ${(1 / props.number) * (props.number - i + 1)})`
          )
        );
    }
    createChart(_list, colors);
  }
);

const createChart = (list: any[], colors: string[]) => {
  if (echartRef.value) {
    const chart = echarts.init(echartRef.value);
    const option = {
      title: {
        text: 'Referer of a Website',
        subtext: 'Fake Data',
        left: 'center',
        show: false
      },
      color: colors,
      tooltip: {
        trigger: 'item'
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        show: false
      },
      series: [
        {
          name: '等级占比',
          type: 'pie',
          radius: '80%',
          data: list,
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          }
        }
      ]
    };
    option && chart.setOption(option);
    nextTick(() => {
      chart.resize();
    });
  }
};
</script>
<script lang="ts">
export default {
  name: 'CardLevelProportion'
};
</script>

<template>
  <el-card style="max-width: 480px; margin-top: 10px">
    <template #header>
      <div>
        <span>商圈等级占比</span>
      </div>
    </template>
    <div ref="echartRef" style="height: 300px; width: 370px"></div>
  </el-card>
</template>

<style scoped lang="scss"></style>
