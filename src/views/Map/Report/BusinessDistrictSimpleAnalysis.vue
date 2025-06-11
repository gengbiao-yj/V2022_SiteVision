<!-- 商圈分析 -->
<script setup lang="ts">
import echarts from '@/plugin/Echarts';
import { getBusinessDataByLocation } from '@/apis/user';
import { basicStore } from '@/pinia';

const props = defineProps({
  lng: {
    type: Number,
    required: true
  },
  lat: {
    type: Number,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  adcode: {
    type: String,
    required: true
  }
});
const colors = inject('colors');
const userInfo = basicStore.getUserInfo();
const echartRef = ref<HTMLDivElement>();

const drawEcharts = (data: any) => {
  if (!echartRef.value) return;
  const myChart = echarts.init(echartRef.value);
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    grid: {
      left: '2%',
      top: '6%',
      right: '2%',
      bottom: '5%',
      containLabel: true
    },
    xAxis: [
      {
        type: 'category',
        data: data.map(e => e.typeName),
        axisTick: {
          alignWithLabel: true
        }
      }
    ],
    yAxis: [
      {
        type: 'value'
      }
    ],
    series: [
      {
        name: '数量',
        type: 'bar',
        barWidth: '50%',
        data: data.map((e: any, i: number) => ({
          value: e.count,
          itemStyle: { color: colors[i] }
        })),
        label: {
          show: true, // 显示标签
          position: 'top', // 标签位置在柱状图顶部
          formatter: '{c}', // 显示数值
          color: '#000', // 标签颜色
          fontSize: 12, // 标签字体大小
          fontWeight: 'bold' // 标签字体加粗
        }
      }
    ]
  };

  option && myChart.setOption(option);
  nextTick(() => {
    myChart.resize();
  });
};

onMounted(() => {
  getBusinessDataByLocation({
    location: Array.isArray(props.location)
      ? JSON.stringify(props.location)
      : props.location,
    districtCode: props.adcode,
    longitude: props.lng,
    latitude: props.lat,
    cusNo: userInfo.cusNo
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      drawEcharts(data.data);
    }
  });
});
</script>
<script lang="ts">
export default {
  name: 'BusinessDistrictSimpleAnalysis'
};
</script>

<template>
  <div class="map-container">
    <el-row class="mg-t-20">
      <div ref="echartRef" style="width: 100%; height: 300px"></div>
    </el-row>
  </div>
</template>

<style scoped lang="scss">
.map-container {
  width: 100% !important;
}
</style>
