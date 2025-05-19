<script setup lang="ts">
import { calculateCenter } from '@/utils';
import mapboxgl from 'mapbox-gl';

const props = defineProps({
  location: {
    type: String,
    required: true
  },
  item: {
    type: Object,
    required: true
  },
  geoData: {
    type: Array,
    required: true
  }
});
const _sourceData = computed(() => {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: JSON.parse(props.location)
        }
      }
    ]
  };
});
const mapContainerRef = ref<HTMLDivElement>();
let map: mapboxgl.Map;
const setCenterAndAreaBound = (center: [number, number]) => {
  const ti = setTimeout(() => {
    // 画商圈边界
    map.addSource('geojson-data2', {
      type: 'geojson',
      data: _sourceData.value
    });
    map.addLayer({
      id: 'geojson-data-line2',
      type: 'line',
      source: 'geojson-data2',
      paint: {
        'line-color': '#0467fe',
        'line-width': 2
      },
      minzoom: 8,
      maxzoom: 16
    });
    // 正方形网格
    // 将正方形图层添加到地图
    const number = props.geoData.map((e: any) => e[props.item.key]);
    // 找到最小值和最大值
    const min = Math.min(...number);
    const max = Math.max(...number);
    const features = props.geoData.map((item: any) => {
      const opacity =
        min === max ? 0.25 : (item[props.item.key] - min) / (max - min);
      return {
        type: 'Feature',
        properties: {
          number: item[props.item.key],
          opacity: opacity <= 0.1 ? 0.25 : opacity
        },
        geometry: {
          type: 'Polygon',
          coordinates: JSON.parse(item.location)
        }
      };
    });
    map.addSource('squares', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: features
      }
    });
    map.addLayer({
      id: 'squares-layer',
      type: 'fill',
      source: 'squares',
      paint: {
        // 'fill-color': '#0082ff',
        'fill-color': props.item.fillColor,
        'fill-opacity': ['get', 'opacity']
      },
      minzoom: 8,
      maxzoom: 18
    });

    // 添加 symbol 图层，用于显示数字
    map.addSource('points', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: props.geoData.map((item: any) => ({
          type: 'Feature',
          properties: {
            label: item[props.item.key]
          },
          geometry: {
            type: 'Point',
            coordinates: JSON.parse(item.location)[0][0]
          }
        }))
      }
    });
    map.addLayer({
      id: 'points-label',
      type: 'symbol',
      source: 'points',
      layout: {
        'text-field': ['get', 'label'], // 从数据中获取 label 字段的值
        'text-size': 11,
        'text-offset': [1, -1], // 调整文本位置
        'text-anchor': 'center' // 文本锚点
      },
      paint: {
        'text-color': '#fff', // 文本颜色
        'text-halo-color': '#fff', // 光晕颜色
        'text-halo-width': 0.5 // 光晕宽度
      },
      minzoom: 8,
      maxzoom: 18
    });

    map.resize();
    clearTimeout(ti);
  }, 50);
};

onMounted(() => {
  if (mapContainerRef.value) {
    const centerPoint = calculateCenter(
      _sourceData.value.features[0].geometry.coordinates[0]
    ) as any;
    map = new mapboxgl.Map({
      container: mapContainerRef.value,
      style: {
        version: 8,
        sources: {
          'gd-tile': {
            type: 'raster',
            tiles: [
              'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}' // 高德地图
            ],
            tileSize: 256
          }
        },
        layers: [
          {
            id: 'gd-tile',
            type: 'raster',
            source: 'gd-tile',
            layout: { visibility: 'visible' }
          }
        ],
        glyphs: 'mapbox://fonts/mapbox/{fontstack}/{range}.pbf' // 添加 glyphs
      },
      center: centerPoint, // 初始化中心点
      zoom: 14, // 初始化层级
      minZoom: 3,
      maxZoom: 17,
      scrollZoom: false,
      preserveDrawingBuffer: true
    });
    setCenterAndAreaBound(centerPoint);
  }
});
</script>
<script lang="ts">
export default {
  name: 'PopulationPassengerFlowAnalysisItem'
};
</script>

<template>
  <div class="root-container">
    <div class="tag" :style="{ background: item.background }">
      <span>{{ item.title }}</span>
      <span>{{ item.number }}</span>
      <el-image
        :src="require(`@/assets/img/report/${item.icon1}.png`)"
        style="width: 20px"
      />
    </div>
    <div ref="mapContainerRef" class="map mg-t-20"></div>
  </div>
</template>

<style scoped lang="scss">
.root-container {
  margin: 20px 10px 0;
  //box-shadow: #a7a5a5 0.2px 2px 8px;
  filter: drop-shadow(0.2px 2px 8px #a7a5a5);
  background-color: #f5f5f5;
  border-radius: 20px;
  overflow: hidden;
  .tag {
    width: calc(100% - 40px);
    height: 125px;
    margin: 20px;
    border-radius: 15px;
    color: #fff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    padding: 20px 20px 30px 20px;
    position: relative;

    > .el-image {
      position: absolute;
      right: 20px;
      bottom: 48%;
      color: white;
    }

    > span:nth-child(1) {
      font-size: 15px;
    }
    > span:nth-child(2) {
      font-size: 26px;
    }
  }

  .map {
    @include box-size(100%, 500px);
  }

  &:deep(.mapboxgl-ctrl-logo) {
    display: none !important;
  }
}
</style>
