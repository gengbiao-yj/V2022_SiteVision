<!-- 交通分析 -->
<script setup lang="ts">
import mapboxgl from 'mapbox-gl';
import { createGeoJSONCircle } from '@/utils';
import { getBusinessDataByLocation } from '@/apis/user';
import { getCircumcircleCenter } from '@/utils/map';
import * as turf from '@turf/turf';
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
  }
});
const adcode = inject('adcode');
const colors = inject('colors');
const userInfo = basicStore.getUserInfo();
const mapContainerRef = ref<HTMLDivElement>();
let map: mapboxgl.Map;
const tableData = ref([]);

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
    getBusinessDataByLocation({
      location: props.location,
      districtCode: adcode.value,
      longitude: props.lng,
      latitude: props.lat,
      cusNo: userInfo.cusNo
    }).then(res => {
      const { code, data } = res;
      if (code === 200) {
        tableData.value = data.traffic.map((e: any, i: number) => {
          return {
            name: e.typeName,
            number: e.poiDataList.length
          };
        });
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
          maxzoom: 18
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
          maxzoom: 18
        });
        // 绘制标记点
        const _points = {
          type: 'FeatureCollection',
          features: []
        };
        data.traffic.forEach((e: any, i: number) => {
          e.poiDataList.forEach((e2: any) => {
            _points.features.push({
              type: 'Feature',
              properties: { color: colors[i], label: i + 1 },
              geometry: {
                type: 'Point',
                coordinates: [parseFloat(e2.Longitude), parseFloat(e2.Latitude)]
              }
            });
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
            'circle-radius': 6,
            'circle-color': ['get', 'color'], // 根据属性设置颜色
            'circle-stroke-color': '#aaa', // 根据属性设置边框颜色
            'circle-stroke-width': 1 // 边框宽度
          },
          minzoom: 8,
          maxzoom: 18
        });
        map.resize();
      }
    });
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
  name: 'TrafficAnalysis'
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
          height="400"
          size="small"
          header-row-class-name="table-header-row"
        >
          <el-table-column
            type="index"
            label="序号"
            width="50"
            align="center"
          />
          <el-table-column label="类别" width="auto" show-overflow-tooltip>
            <template #default="{ row, $index }">
              <div
                style="
                  display: flex;
                  align-items: center;
                  justify-content: flex-start;
                "
              >
                <span
                  :style="{ backgroundColor: colors[$index] }"
                  style="
                    width: 15px;
                    height: 15px;
                    border-radius: 50%;
                    margin: 0 5px 0 0;
                  "
                ></span>
                <span>{{ row.name }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="number" label="数量" width="200" />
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
    @include box-size(100%, 400px);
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
}
</style>
