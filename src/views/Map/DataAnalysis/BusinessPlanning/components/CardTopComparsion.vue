<!-- 商圈等级占比 -->
<script setup lang="ts">
import echarts from '@/plugin/Echarts';
import type { ElSelect } from 'element-plus';

const props = defineProps({
  data: {
    type: Array,
    required: true
  },
  ranking: {
    type: Number,
    required: true
  },
  excludeKeys: {
    type: Array,
    required: true
  }
});

const echartRef = ref<HTMLDivElement>();
const selected = ref<any[]>([]);
const list = ref<any[]>([]); // 名次列表
let chart: any;

// 预生成20个颜色
const presetColors = [
  '#ff9ff3',
  '#feca57',
  '#ff6b6b',
  '#0abde3',
  '#c7ecee',
  '#778ca3',
  '#1dd1a1',
  '#6c5ce7',
  '#badc58',
  '#e84118',
  '#f8efba',
  '#9980fa',
  '#22a6b3',
  '#eab543',
  '#3c40c6',
  '#535c68'
];

watch(
  () => props.data,
  data => {
    list.value = data.slice(0, Math.min(props.ranking, data.length));
  }
);

// 处理雷达图数据
const handleCreateRader = () => {
  const raderData = list.value.filter(item => selected.value.includes(item.id));
  console.log(raderData);
  createChart(raderData);
};

const createChart = (list: any[]) => {
  if (echartRef.value) {
    if (chart) {
      chart.dispose(); // 关键：销毁旧实例
      chart = null;
    }
    !chart && (chart = echarts.init(echartRef.value));
    const option = {
      title: {
        text: '',
        show: false
      },
      legend: {
        data: list.map(e => `Top${e.ranking}：${e.id}`),
        type: 'scroll', // 关键：启用滚动模式
        left: 10, // 距离右侧距离
        top: 0, // 垂直居中
        width: '80%', // 限制宽度
        itemGap: 5, // 图例项间距
        textStyle: {
          width: 100, // 限制文本宽度
          overflow: 'truncate', // 超出部分显示...
          ellipsis: '...'
        },
        pageIconSize: 10, // 翻页按钮大小
        pageTextStyle: {
          color: '#333'
        }
      },
      grid: {
        // 为雷达图设置布局区域
        left: '3%', // 左侧留出空间
        right: '3%', // 右侧留出legend空间
        top: '22%',
        bottom: '10%'
      },
      radar: {
        radius: '72%',
        indicator: Object.entries(list[0])
          .filter(([key]) => !props.excludeKeys.includes(key))
          .map(([key, value]) => {
            return {
              name: `${value.name}(分)`,
              max: 100
            };
          }),
        axisName: {
          lineHeight: -12,
          padding: [0, 0],
          fontSize: 11,
          color: '#333'
        }
      },
      series: list.map((item, index) => {
        const color = presetColors[index];
        return {
          name: `Top${item.ranking}：${item.id}`,
          type: 'radar',
          itemStyle: { color },
          lineStyle: {
            color, // 使用与itemStyle相同的颜色
            opacity: 1
          },
          emphasis: {
            lineStyle: {
              width: 4
            }
          },
          data: [
            {
              value: Object.entries(item)
                .filter(([key]) => !props.excludeKeys.includes(key))
                .map(([key, value]) => {
                  return parseFloat(value.score);
                }),
              name: '',
              areaStyle: {
                color: 'rgba(175,177,180,0.35)',
                opacity: 0.6
              }
            }
          ]
        };
      })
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
  name: 'CardTopComparsion'
};
</script>

<template>
  <el-card style="max-width: 480px; margin-top: 10px">
    <template #header>
      <div>
        <span>Top商圈指标特征</span>
      </div>
    </template>
    <el-row>
      <el-form>
        <el-form-item label="选择对比商圈">
          <el-select
            v-model="selected"
            style="width: 100%"
            multiple
            clearable
            @change="handleCreateRader"
          >
            <el-option
              v-for="(e, i) in list"
              :key="i"
              :label="`Top${e.ranking}：${e.id}`"
              :value="e.id"
            >
            </el-option>
          </el-select>
        </el-form-item>
      </el-form>
    </el-row>
    <div ref="echartRef" style="height: 300px; width: 370px"></div>
  </el-card>
</template>

<style scoped lang="scss"></style>
