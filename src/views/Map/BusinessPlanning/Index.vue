<script setup lang="ts">
import mapboxgl from 'mapbox-gl';
import { AMAP, BASE_URL, urlKey } from '@/plugin/Axios/config';
import { storage } from '@/utils';
import { getCusOwnBrandInfo } from '@/apis/user';
import { basicStore } from '@/pinia';

const userInfo = basicStore.getUserInfo();
const mapContainerRef = ref<HTMLDivElement>();
let map: mapboxgl.Map;
mapboxgl.accessToken = AMAP.AMAP_ACCESSTOKEN;
const loading = ref(false);
const curPos = storage.getSession('currentPosition').value;
const centerLngLat = [
  curPos.centerLngLat.lng || 113.84393575783025,
  curPos.centerLngLat.lat || 38.47761976177992
];
const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL.split('.cn/');
const fileUrl = `${baseURLArr[0]}.cn/`;
let brands = '';
const sourceId = 'business_planning-layerSource';

// 获取自有品牌数据
const handleGetCusOwnBrandInfo = async () => {
  const { code, data } = await getCusOwnBrandInfo({
    cusNo: userInfo.cusNo
  });
  if (code === 200) {
    if (Array.isArray(data)) {
      brands = data.map((item: any) => item.brandCode).join(',');
      handleAddHoneycombLayer();
      handleAddBusinessLayer(data);
    }
  }
};

// 创建自有品牌门店图层
const handleAddBusinessLayer = (data: any) => {
  Array.isArray(data) &&
    data.forEach((item: any) => {
      if (!map.hasImage(item.brandCode)) {
        const url = fileUrl + item.storeIcon;
        map.loadImage(url, (err, img) => {
          if (err) throw err;
          if (img) {
            map.addImage(item.brandCode, img);
          } else {
            throw new Error('image is undefined');
          }
        });
      }
      // 添加图标图层
      map.addLayer({
        id: item.brandCode,
        type: 'symbol',
        source: sourceId,
        'source-layer': item.brandCode,
        layout: {
          'icon-image': item.brandCode,
          'icon-size': 0.3,
          'icon-offset': [0, -20],
          'icon-allow-overlap': true
        },
        paint: {},
        minzoom: 12,
        maxzoom: 18
      });
    });
};

// 创建蜂窝图层
const handleAddHoneycombLayer = () => {
  map.addSource(sourceId, {
    type: 'vector',
    tiles: [
      `${baseURL}/SitesVision-mapdata/common/tile/business/${brands}/{z}/{x}/{y}.pbf`
    ],
    promoteId: 'id'
  });
  // 将数字范围0-103785分成10段，每段区一种颜色
  const colorStops = [
    // 绿色色调
    // [0, 'rgba(247,252,245,0)'], // 0人（透明）
    // [100, 'rgba(227,252,208,0.6)'], // 极低密度
    // [1000, 'rgba(178,226,156,0.7)'],
    // [5000, 'rgba(102,194,164,0.8)'],
    // [10000, 'rgba(44,162,95,0.9)'],
    // [30000, 'rgba(0,109,44,0.9)'],
    // [60000, 'rgba(24,78,69,0.9)'],
    // [103785, 'rgba(13,48,32,0.9)'] // 最高密度

    // 橙红色色调
    [0, 'rgba(255,255,229,0)'], // 0人（透明）
    [100, 'rgba(255,247,188,0.6)'], // 极低密度
    [1000, 'rgba(254,227,145,0.7)'],
    [5000, 'rgba(254,196,79,0.8)'],
    [10000, 'rgba(254,153,41,0.9)'],
    [30000, 'rgba(236,112,20,0.9)'],
    [60000, 'rgba(204,76,2,0.9)'],
    [103785, 'rgba(153,52,4,0.9)'] // 最高密度
  ];
  map.addLayer(
    {
      id: 'honeycombFill',
      type: 'fill',
      source: sourceId,
      'source-layer': 'business',
      paint: {
        'fill-color': {
          property: 'total', // 替换为你的数据属性名
          stops: colorStops,
          default: 'rgba(247,252,245,0)' // 默认颜色
        },
        // 'fill-opacity': 0.8,
        'fill-opacity': 0.9,
        // 'fill-outline-color': 'rgba(255,255,255,0.2)'
        'fill-outline-color': 'rgba(255,255,255,0.3)'
      },
      minzoom: 12,
      maxzoom: 18
    },
    'backgroundLayer'
  );
  map.on('click', 'honeycombFill', (e: any) => {
    console.log(e.features[0]);
  });

  map.addLayer(
    {
      id: 'honeycombLine',
      type: 'line',
      source: sourceId,
      'source-layer': 'business',
      paint: {
        'line-color': {
          property: 'total', // 替换为你的数据属性名
          stops: colorStops,
          default: 'rgba(247,252,245,0)' // 默认颜色
        },
        'line-width': 1
      },
      minzoom: 12,
      maxzoom: 18
    },
    'backgroundLayer'
  );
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
      center: centerLngLat, // 初始化中心点
      zoom: 12, // 初始化层级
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
    map.on('load', () => {
      map.addLayer({
        id: 'backgroundLayer',
        type: 'background',
        paint: {
          'background-color': 'rgba(255, 255, 255, 0)' // 背景层透明
        }
      });
      handleGetCusOwnBrandInfo();
    });
  }
});
</script>
<script lang="ts">
export default {
  name: 'BusinessPlanning'
};
</script>

<template>
  <div class="map-container">
    <div ref="mapContainerRef" v-loading="loading" class="map"></div>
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

  &:deep(.mapboxgl-popup-close-button) {
    width: 20px;
    font-size: 15px;
  }
}
</style>
