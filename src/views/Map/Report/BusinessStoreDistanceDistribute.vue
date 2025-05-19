<!-- 商圈分析店铺距离分布 -->
<script setup lang="ts">
import mapboxgl from 'mapbox-gl';
import { createGeoJSONCircle } from '@/utils';
import * as turf from '@turf/turf';
import { getCircumcircleCenter } from '@/utils/map';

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
  storeData: {
    type: Array,
    required: true
  }
});
const mapContainerRef = ref<HTMLDivElement>();
let map: mapboxgl.Map;
const tableData = ref([
  { name: '麦当劳', length: 58 },
  { name: '肯德基', length: 58 },
  { name: '汉堡王', length: 58 },
  { name: '德克士', length: 58 },
  { name: '老娘舅', length: 58 },
  { name: '真功夫', length: 58 }
]);
const _borderData = computed(() => {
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

const setCenterAndAreaBound = (center: [number, number]) => {
  const ti = setTimeout(() => {
    // 画边界
    map.addSource('geojson-border', {
      type: 'geojson',
      data: _borderData.value
    });
    map.addLayer({
      id: 'geojson-border-line',
      type: 'line',
      source: 'geojson-border',
      paint: {
        'line-color': '#0467fe',
        'line-width': 2
      },
      minzoom: 8,
      maxzoom: 17
    });
    // 画圈
    const _center = getCircumcircleCenter(
      _borderData.value.features[0].geometry.coordinates[0]
    );
    const length =
      turf.distance(
        _center,
        _borderData.value.features[0].geometry.coordinates[0][0],
        { units: 'kilometers' }
      ) * 2;
    const _sourceData = {
      type: 'FeatureCollection',
      features: []
    };
    const radius = [];
    for (let i = 0.1; i <= length; i = i + 0.2) {
      radius.push(i);
    }
    radius.forEach(e => {
      const ret = createGeoJSONCircle(center, e, 64);
      const feature = {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [ret]
        },
        properties: {}
      };
      _sourceData.features.push(feature);
    });
    map.addSource('geojson-data2', {
      type: 'geojson',
      data: _sourceData
    });
    map.addLayer({
      id: 'geojson-data-line2',
      type: 'line',
      source: 'geojson-data2',
      paint: {
        'line-color': '#1cb2b8',
        'line-width': 1,
        'line-dasharray': [4, 4]
      },
      minzoom: 8,
      maxzoom: 17
    });
    // 绘制标记点
    const _points = {
      type: 'FeatureCollection',
      features: []
    };
    props.storeData.forEach((e: any, i: number) => {
      _points.features.push({
        type: 'Feature',
        properties: { color: '#ef233c', label: i + 1 },
        geometry: {
          type: 'Point',
          coordinates: [e.Longitude, e.Latitude]
        }
      });
    });
    map.addSource('points', {
      type: 'geojson',
      data: _points
    });
    map.addLayer({
      id: 'points',
      type: 'circle',
      source: 'points',
      paint: {
        'circle-radius': 8,
        'circle-color': '#ff9100' // 根据属性设置颜色
      }
    });
    // 添加 symbol 图层，用于显示数字
    map.addLayer({
      id: 'points-label',
      type: 'symbol',
      source: 'points',
      layout: {
        'text-field': ['get', 'label'], // 从数据中获取 label 字段的值
        'text-size': 12,
        'text-offset': [0, 0], // 调整文本位置
        'text-anchor': 'center' // 文本锚点
      },
      paint: {
        'text-color': '#fff', // 文本颜色
        'text-halo-color': '#fff', // 光晕颜色
        'text-halo-width': 0.5 // 光晕宽度
      }
    });
    map.resize();
    tableData.value = props.storeData.map(e => ({
      name: e.Name,
      length: parseInt(e.Distance)
    }));
    clearTimeout(ti);
  }, 50);
};

onMounted(() => {
  if (mapContainerRef.value) {
    const centerPoint = [props.lng, props.lat];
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
  name: 'BusinessStoreDistanceDistribute'
};
</script>

<template>
  <div class="map-container">
    <el-row class="mg-t-20">
      <el-col :span="12" class="pd-r-10">
        <div ref="mapContainerRef" class="map"></div>
      </el-col>
      <el-col :span="12">
        <el-table
          :data="tableData"
          style="width: 100%"
          border
          height="482"
          size="small"
          header-row-class-name="table-header-row"
          row-class-name="table-row"
        >
          <el-table-column type="index" label="序号" width="50" />
          <el-table-column
            prop="name"
            label="店铺名称"
            width="auto"
            show-overflow-tooltip
          />
          <el-table-column prop="length" label="距离（米）" width="120" />
        </el-table>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped lang="scss">
.map-container {
  width: 100% !important;
  position: relative;

  .map {
    @include box-size(100%, 482px);
  }

  &:deep(.mapboxgl-ctrl-logo) {
    display: none !important;
  }

  &:deep(.table-header-row) {
    background-color: #ffcc99 !important;
    border-color: #ffcc99;
    > th.el-table__cell {
      background-color: #ffcc99 !important;
      color: #333 !important;
    }
  }

  &:deep(.table-row) {
    td.el-table__cell {
      padding: 3px 0 !important;
    }
  }
}
</style>
