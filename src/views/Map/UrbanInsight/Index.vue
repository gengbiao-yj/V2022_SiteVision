<script setup lang="ts">
import mapboxgl from 'mapbox-gl';
import axios from 'axios';
import { AMAP } from '@/plugin/Axios/config';
import * as echarts from 'echarts';
import BrandComparisonAnalysis from '@/views/Map/UrbanInsight/components/BrandComparisonAnalysis.vue';

const mapContainerRef = ref<HTMLDivElement>();
let map: mapboxgl.Map;
mapboxgl.accessToken = AMAP.AMAP_ACCESSTOKEN;
const drawerVisible = ref(true);

const createPieChart = (data: any, name: string) => {
  const container = document.createElement('div');
  container.style.width = '90px';
  container.style.height = '90px';
  container.style.backgroundColor = '#fff';
  container.style.borderRadius = '50%';

  const chart = echarts.init(container);
  chart.setOption({
    series: [
      {
        type: 'pie',
        data: data,
        radius: ['60%', '90%'],
        label: {
          show: false // 隐藏标签
        },
        itemStyle: {
          borderColor: '#333',
          borderWidth: 1
        }
      }
    ],
    graphic: [
      {
        type: 'text',
        left: 'center',
        top: 'center',
        zlevel: 2,
        style: {
          text: name, // 中间显示的文字
          fill: '#333', // 文字颜色
          fontSize: 12, // 文字大小
          fontWeight: 'bold' // 文字加粗
        }
      }
    ]
  });
  chart.on('click', e => {
    console.log(e);
    drawerVisible.value = true;
  });
  return container;
};

const setProvincesBound = () => {
  const rootPath =
    process.env.NODE_ENV === 'development'
      ? '/'
      : process.env.VUE_APP_ROUTER_BASE_PATH;
  axios.get(`${rootPath}chinaGeo.json`).then(res => {
    res.data.features.forEach((e: any) => {
      const random = Math.random();
      e.properties.opacity = random < 0.1 ? 0.15 : random > 0.9 ? 0.9 : random;
    });
    map.addSource('provincesBound', {
      type: 'geojson',
      data: res.data
    });
    // 添加省界
    map.addLayer({
      id: 'provincesBoundFill',
      type: 'fill',
      source: 'provincesBound',
      paint: {
        'fill-color': '#00c1c7',
        'fill-opacity': ['get', 'opacity']
      },
      minzoom: 3,
      maxzoom: 14
    });
    // 添加省界线
    map.addLayer({
      id: 'provincesBoundLine',
      type: 'line',
      source: 'provincesBound',
      paint: {
        'line-color': '#7b9a97',
        'line-width': 2
      },
      minzoom: 3,
      maxzoom: 17
    });
    // 添加饼图
    const provincesData = res.data.features.map((e: any) => {
      return {
        name: e.properties.name,
        center: e.properties.center,
        data: [
          { value: 30, name: '肯德基', province: e.properties.name },
          { value: 20, name: '麦当劳', province: e.properties.name },
          { value: 50, name: '汉堡王', province: e.properties.name }
        ]
      };
    });
    provincesData.forEach(province => {
      const pieChart = createPieChart(province.data, province.name);

      const marker = new mapboxgl.Marker({ element: pieChart })
        .setLngLat(province.center) // 设置省的中心点
        .addTo(map);
    });
    map.resize();
  });
};

onMounted(() => {
  if (mapContainerRef.value) {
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
      center: [113.84393575783025, 38.47761976177992], // 初始化中心点
      zoom: 4, // 初始化层级
      minZoom: 3,
      maxZoom: 17,
      preserveDrawingBuffer: true
    });
    //整数倍缩放
    map.scrollZoom.setWheelZoomRate(1);
    map.on('zoomend', function (e) {
      const zoom = map.getZoom();
      const zoomInt = parseInt(zoom);
      if (zoom !== zoomInt) {
        map.zoomTo(zoomInt);
      } //保证整数倍缩放
    });
    setProvincesBound();
  }
});
</script>
<script lang="ts">
export default {
  name: 'UrbanInsight'
};
</script>

<template>
  <div class="map-container">
    <div ref="mapContainerRef" class="map"></div>
    <BrandComparisonAnalysis v-model:visible="drawerVisible" />
  </div>
</template>

<style scoped lang="scss">
.map-container {
  width: 100%;
  height: 100%;
  position: relative;

  .map {
    @include box-size(100%, 100%);
  }

  &:deep(.mapboxgl-ctrl-logo) {
    display: none !important;
  }
}
</style>
