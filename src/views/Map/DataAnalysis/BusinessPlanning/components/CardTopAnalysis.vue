<script setup lang="ts">
import { map } from '@/views/Map/utils';

const props = defineProps({
  data: {
    type: Array,
    required: true
  },
  ranking: {
    type: Number,
    required: true
  }
});

const list = ref<any[]>([]); // 名次列表
const _ranking = ref(props.ranking); // 排名

watch(
  () => props.data,
  data => {
    list.value = data.slice(0, Math.min(_ranking.value, data.length));
    handleCreateRankingTag();
  }
);

// 地图上创建排名标签
const handleCreateRankingTag = () => {
  handleResetLayer();
  const _points = {
    type: 'FeatureCollection',
    features: []
  };
  list.value.forEach((e: any, i: number) => {
    const item = {
      type: 'Feature',
      properties: { label: i + 1 },
      geometry: {
        type: 'Point',
        coordinates: e.center
      }
    };
    _points.features.push(item);
  });
  map.value.addSource('rankingTag', {
    type: 'geojson',
    data: _points
  });
  map.value.addLayer({
    id: 'rankingTagPoint',
    type: 'circle',
    source: 'rankingTag',
    paint: {
      'circle-radius': 18,
      'circle-color': '#029894' // 根据属性设置颜色
    },
    minzoom: 10,
    maxzoom: 18
  });
  // 添加 symbol 图层，用于显示数字
  map.value.addLayer({
    id: 'rankingTagText',
    type: 'symbol',
    source: 'rankingTag',
    layout: {
      'text-field': ['get', 'label'], // 从数据中获取 label 字段的值
      'text-size': 15,
      'text-offset': [0, 0], // 调整文本位置
      'text-anchor': 'center' // 文本锚点
    },
    paint: {
      'text-color': '#fff', // 文本颜色
      'text-halo-color': '#fff', // 光晕颜色
      'text-halo-width': 0.5 // 光晕宽度
    },
    minzoom: 10,
    maxzoom: 18
  });
};

const handleResetLayer = () => {
  if (map.value) {
    map.value.getLayer('rankingTagPoint') &&
      map.value.removeLayer('rankingTagPoint');
    map.value.getLayer('rankingTagText') &&
      map.value.removeLayer('rankingTagText');
    map.value.getSource('rankingTag') && map.value.removeSource('rankingTag');
  }
};

defineExpose({
  reset: handleResetLayer
});
</script>
<script lang="ts">
export default {
  name: 'CardTopAnalysis'
};
</script>

<template>
  <el-card style="max-width: 480px; margin-top: 10px">
    <template #header>
      <div>
        <span>Top分析 - 前{{ _ranking }}名</span>
      </div>
    </template>
    <div class="container">
      <div v-for="item in list" :key="item.id" class="container-row">
        <div class="container-row__bar">
          <div :style="{ width: item.sumScore + '%' }"></div>
        </div>
        <div class="container-row__info">
          <span>ID：{{ item.id }}</span>
          <span>{{ item.sumScore }}</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<style scoped lang="scss">
.container {
  @include flex(column, flex-start, flex-start);
  width: 100%;

  .container-row {
    width: 100%;
    margin-bottom: 8px;

    .container-row__bar {
      width: 100%;
      height: 8px;
      border-radius: 4px;
      overflow: hidden;
      background-color: #ededed;

      > div {
        height: 100%;
        border-radius: 4px;
        background-color: var(--primary-color);
      }
    }

    .container-row__info {
      @include flex(row, space-between, center);
      width: 100%;
      font-size: 15px;

      > span:nth-child(2) {
        font-weight: 600;
      }
    }
  }
}
</style>
