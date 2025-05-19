<!-- 区域信息 -->
<script setup lang="ts">
import mapboxgl, { Marker } from 'mapbox-gl';
import axios from 'axios';
import { getDistrictDataByCode } from '@/apis/user';

const prop = defineProps({
  lng: {
    type: Number,
    required: true
  },
  lat: {
    type: Number,
    required: true
  }
});
const mapContainerRef = ref<HTMLDivElement>();
let map: mapboxgl.Map;
let tooltip: Marker; // 拖拽线指示标签
const analysisData = reactive({
  qu: {},
  shi: {}
});
const adcode = inject('adcode');
const setCenterAndAreaBound = async () => {
  const rootPath =
    process.env.NODE_ENV === 'development'
      ? '/'
      : process.env.VUE_APP_ROUTER_BASE_PATH;
  axios.get(`${rootPath}directGeojson/${adcode.value}.json`).then(res => {
    map.addSource('geojson-data', {
      type: 'geojson',
      data: res.data
    });
    map.addLayer({
      id: 'geojson-data-fill',
      type: 'fill',
      source: 'geojson-data',
      paint: {
        'fill-color': '#0079ba',
        'fill-opacity': 0.2
      },
      minzoom: 8,
      maxzoom: 14
    });
    map.addLayer({
      id: 'geojson-data-line',
      type: 'line',
      source: 'geojson-data',
      paint: {
        'line-color': '#0079ba',
        'line-width': 2
      },
      minzoom: 8,
      maxzoom: 17
    });
    !!tooltip && tooltip.remove();
    const tooltipEl = document.createElement('div');
    tooltipEl.style.width = '20px';
    tooltipEl.style.height = '20px';
    tooltipEl.style.borderRadius = '100%';
    tooltipEl.style.backgroundColor = '#ff00ff';
    tooltipEl.style.border = '1px solid #b602b6';

    tooltip = new Marker({
      element: tooltipEl,
      anchor: 'left',
      offset: [0, 0]
    })
      .setLngLat([prop.lng, prop.lat])
      .addTo(map);
    map.resize();
  });
  getDistrictDataByCode({
    districtCode: adcode.value
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      analysisData.qu = data.qu;
      analysisData.shi = data.shi;
    }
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
        ]
      },
      center: [prop.lng, prop.lat], // 初始化中心点
      zoom: 11, // 初始化层级
      minZoom: 3,
      maxZoom: 17,
      scrollZoom: false,
      preserveDrawingBuffer: true
    });
    setCenterAndAreaBound();
  }
});
</script>
<script lang="ts">
export default {
  name: 'AreaInfo'
};
</script>

<template>
  <div class="map-container">
    <div ref="mapContainerRef" class="map"></div>
    <el-row class="mg-t-20 info-row">
      <el-col :span="6">
        <div class="middle-xy tag-box">
          <el-image
            class="mg-r-10"
            :src="require('@/assets/img/report/home-two.png')"
            style="width: 26px"
          />
          <span>{{ analysisData.shi.cityName }}</span>
        </div>
      </el-col>
      <el-col :span="9">
        <div style="padding: 0 0 0 10px">
          <el-descriptions :column="1" size="small" border>
            <el-descriptions-item label-class-name="city-descriptions">
              <template #label>
                <span>常住人口（百万）</span>
              </template>
              <span>{{ analysisData.shi.permanentPopulation }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="city-descriptions">
              <template #label>
                <span>城镇人口（百万）</span>
              </template>
              <span>{{ analysisData.shi.urbanPopulation }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="city-descriptions">
              <template #label>
                <span>人均GDP（万元）</span>
              </template>
              <span>{{ analysisData.shi.avgGDP }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="city-descriptions">
              <template #label>
                <span>当前门店数（个）</span>
              </template>
              <span>{{ analysisData.shi.storeCount }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="city-descriptions">
              <template #label>
                <span>竞品总数量（个）</span>
              </template>
              <span>{{ analysisData.shi.competitorCount }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </el-col>
      <el-col :span="9">
        <div style="padding: 0 0 0 10px">
          <el-descriptions :column="1" size="small" border>
            <el-descriptions-item label-class-name="city-descriptions">
              <template #label>
                <span>城镇居民人均支出（万元）</span>
              </template>
              <span>{{ analysisData.shi.avgPayOut }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="city-descriptions">
              <template #label>
                <span>城镇人均可支配收入（万元）</span>
              </template>
              <span>{{ analysisData.shi.avgIncome }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="city-descriptions">
              <template #label>
                <span>社会消费品零售总额（十亿元）</span>
              </template>
              <span>{{ analysisData.shi.trscg }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="city-descriptions">
              <template #label>
                <span>门店月均营收（万元）</span>
              </template>
              <span>{{ analysisData.shi.avgStoreIncome }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="city-descriptions">
              <template #label>
                <span>超过20家门店的竞品数量（个）</span>
              </template>
              <span>{{ analysisData.shi.competitorCountOver20 }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </el-col>
    </el-row>
    <el-row class="mg-t-10 info-row">
      <el-col :span="6">
        <div class="middle-xy tag-box">
          <el-image
            class="mg-r-10"
            :src="require('@/assets/img/report/shop.png')"
            style="width: 26px"
          />
          <span>{{ analysisData.qu.districtName }}</span>
        </div>
      </el-col>
      <el-col :span="9">
        <div style="padding: 0 0 0 10px">
          <el-descriptions :column="1" size="small" border>
            <el-descriptions-item label-class-name="district-descriptions">
              <template #label>
                <span>常住人口（万）</span>
              </template>
              <span>{{ analysisData.qu.permanentPopulation }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="district-descriptions">
              <template #label>
                <span>中产阶级人口（万）</span>
              </template>
              <span>{{ analysisData.qu.middleClassPopulation }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="district-descriptions">
              <template #label>
                <span>人均GDP（元）</span>
              </template>
              <span>{{ analysisData.qu.avgGDP }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="district-descriptions">
              <template #label>
                <span>当前门店数（个）</span>
              </template>
              <span>{{ analysisData.qu.storeCount }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="district-descriptions">
              <template #label>
                <span>竞品数（个）</span>
              </template>
              <span>{{ analysisData.qu.competitorCount }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </el-col>
      <el-col :span="9">
        <div style="padding: 0 0 0 10px">
          <el-descriptions :column="1" size="small" border>
            <el-descriptions-item label-class-name="district-descriptions">
              <template #label>
                <span>城镇居民人均支出（万元）</span>
              </template>
              <span>{{ analysisData.qu.avgPayOut }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="district-descriptions">
              <template #label>
                <span>城镇人均可支配收入（万元）</span>
              </template>
              <span>{{ analysisData.qu.avgIncome }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="district-descriptions">
              <template #label>
                <span>社会消费品零售总额（亿元）</span>
              </template>
              <span>{{ analysisData.qu.trscg }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="district-descriptions">
              <template #label>
                <span>门店月均营收（元）</span>
              </template>
              <span>{{ analysisData.qu.avgStoreIncome }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-class-name="district-descriptions">
              <template #label>
                <span>竞品门店数（个）</span>
              </template>
              <span>{{ analysisData.qu.competitorStoreCount }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped lang="scss">
.map-container {
  width: 100% !important;
  position: relative;

  .map {
    @include box-size(100%, 480px);
  }

  &:deep(.mapboxgl-ctrl-logo) {
    display: none !important;
  }

  .info-row {
    //height: 195px;

    .tag-box {
      height: 100%;
      background-color: #666666;

      span {
        font-size: 20px;
        color: white;
        font-weight: 500;
        letter-spacing: 2px;
      }
    }

    &:deep(.el-descriptions__label) {
      width: 200px;

      &.city-descriptions {
        background-color: #00cccc;
        border: 1px solid #ebeef5;
      }
      &.district-descriptions {
        background-color: #ffcc00;
        border: 1px solid #ebeef5;
      }
    }

    &:deep(.el-descriptions__content) {
      text-align: right;
    }
  }
}
</style>
