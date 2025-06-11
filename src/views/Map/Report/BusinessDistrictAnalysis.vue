<!-- 商圈分析 -->
<script setup lang="ts">
import mapboxgl, { Marker } from 'mapbox-gl';
import { calculateCenter, getArea } from '@/utils';
import echarts from '@/plugin/Echarts';
import BusinessStoreDistanceDistribute from '@/views/Map/Report/BusinessStoreDistanceDistribute.vue';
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
  }
});
const colors = inject('colors');
const adcode = inject('adcode');
const storeData = ref([]);
const userInfo = basicStore.getUserInfo();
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
const echartRef = ref<HTMLDivElement>();
let map: mapboxgl.Map;
let areaTooltip: Marker; // 拖拽线指示标签
const tableData = ref([
  { name: '景峰', length: 58, people: 200000, people2: 130000 },
  { name: '金鹰', length: 58, people: 200000, people2: 130000 }
]);

const setCenterAndAreaBound = (center: [number, number]) => {
  const minLat = Math.min(
    ..._sourceData.value.features[0].geometry.coordinates[0].map(
      (item: any) => item[1]
    )
  );
  const areaTooltipPoint = [center[0], minLat];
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
        // 画边界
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
        // 绘制面积tip
        !!areaTooltip && areaTooltip.remove();
        const tooltipEl = document.createElement('div');
        tooltipEl.style.width = '120px';
        tooltipEl.style.height = '25px';
        tooltipEl.style.backgroundColor = '#fff';
        tooltipEl.style.color = '#0033ff';
        tooltipEl.style.textAlign = 'center';
        tooltipEl.style.fontSize = '15px';
        tooltipEl.style.fontWeight = '600';
        tooltipEl.style.lineHeight = '23px';
        tooltipEl.style.borderRadius = '3px';
        tooltipEl.innerText =
          '面积：' +
          getArea(_sourceData.value.features[0].geometry.coordinates[0]);
        areaTooltip = new Marker({
          element: tooltipEl,
          anchor: 'left',
          offset: [-60, 20]
        })
          .setLngLat(areaTooltipPoint as any)
          .addTo(map);
        // 绘制标记点
        const _points = {
          type: 'FeatureCollection',
          features: []
        };
        data.data.forEach((e: any, i: number) => {
          e.poiDataList.forEach((e2: any) => {
            _points.features.push({
              type: 'Feature',
              properties: { color: colors[i], label: i + 1 },
              geometry: {
                type: 'Point',
                coordinates: [e2.Longitude, e2.Latitude]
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
          }
        });
        map.resize();
        drawEcharts(data.data, data.mall);
        storeData.value = data.store;
      }
    });
    clearTimeout(ti);
  }, 120);
};

const drawEcharts = (data: any, mall: any) => {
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
  tableData.value = mall.map((e: any) => ({
    name: e.Name,
    length: parseInt(e.Distance),
    people: 0,
    people2: 0
  }));

  option && myChart.setOption(option);
  nextTick(() => {
    myChart.resize();
  });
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
        ]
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
  name: 'BusinessDistrictAnalysis'
};
</script>

<template>
  <div class="map-container">
    <div ref="mapContainerRef" class="map"></div>
    <el-row class="mg-t-20">
      <el-col :span="12">
        <div ref="echartRef" style="width: 100%; height: 300px"></div>
      </el-col>
      <el-col :span="12">
        <el-table
          :data="tableData"
          style="width: 100%"
          height="300"
          border
          size="small"
          header-row-class-name="table-header-row"
        >
          <el-table-column
            type="index"
            label="序号"
            width="50"
            align="center"
          />
          <el-table-column
            prop="name"
            label="商场名称"
            width="auto"
            show-overflow-tooltip
          />
          <el-table-column prop="length" label="距离（米）" width="100" />
          <el-table-column prop="people" label="周末和节假日人流" width="140" />
          <el-table-column prop="people2" label="工作日人流" width="100" />
        </el-table>
      </el-col>
    </el-row>
    <BusinessStoreDistanceDistribute
      v-if="storeData.length"
      :lat="props.lat"
      :lng="props.lng"
      :location="props.location"
      :store-data="storeData"
    />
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
