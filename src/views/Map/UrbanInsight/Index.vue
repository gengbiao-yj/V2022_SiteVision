<script setup lang="ts">
import mapboxgl, { MapMouseEvent, Marker, Popup } from 'mapbox-gl';
import axios from 'axios';
import { AMAP } from '@/plugin/Axios/config';
import { getBrandCount } from '@/apis/user';
import echarts from '@/plugin/Echarts';
import BrandComparisonAnalysis from '@/views/Map/UrbanInsight/components/BrandComparisonAnalysis.vue';

const mapContainerRef = ref<HTMLDivElement>();
let map: mapboxgl.Map;
mapboxgl.accessToken = AMAP.AMAP_ACCESSTOKEN;
const drawerVisible = ref(true);
const brandDataList = ref([]); // 查出来的当前选中品牌的数据（边界是全国各省份或省份各市区）
const checkBrandList = ref([]);
const loading = ref(false);
const markerList: Marker[] = [];
const location = ref('');
const provinceCode = ref(0);
let mapboxPopup: Popup;
provide('location', location);

const createPieChart = (data: any, name: string) => {
  const container = document.createElement('div');
  container.style.width = '70px';
  container.style.height = '70px';
  container.style.backgroundColor = '#fff';
  container.style.borderRadius = '50%';
  const chart = echarts.init(container);
  chart.setOption({
    series: [
      {
        type: 'pie',
        data: data,
        label: {
          show: true, // 显示标签
          formatter: '{c}', // b表示数据项名称，c表示数值
          fontSize: 10, // 调小字体
          alignTo: 'edge', // 标签对齐方式
          margin: 10, // 标签间隔
          color: '#333'
        },
        radius: ['60%', '90%'],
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
  chart.on('mouseover', e => {
    if (e.data) {
      const data: any = e.data;
      if (mapboxPopup) {
        mapboxPopup.remove(); // 移除上一个弹窗
      }
      let str = `<h4>${data.label}</h4>`;
      data.list.forEach((e: any) => {
        str = str + `<div>${e.name}: ${e.value}</div>`;
      });
      mapboxPopup = new mapboxgl.Popup()
        .setLngLat(data.center) // 使用省的中心坐标
        .setHTML(str)
        .addTo(map);
    }
  });
  chart.on('click', e => {
    drawerVisible.value = true;
  });
  return container;
};

const setProvincesBound = (adcode = 0) => {
  const rootPath =
    process.env.NODE_ENV === 'development'
      ? '/'
      : process.env.VUE_APP_ROUTER_BASE_PATH;
  const url = adcode === 0 ? 'chinaGeo.json' : `cityGeojson/${adcode}.json`;
  axios
    .get(`${rootPath}${url}`)
    .then(res => {
      if (map.getLayer('provincesBoundFill')) {
        map.off('click', 'provincesBoundFill', handleProvincesFillClick);
        map.removeLayer('provincesBoundFill');
      }
      map.getLayer('provincesBoundLine') &&
        map.removeLayer('provincesBoundLine');
      map.getSource('provincesBound') && map.removeSource('provincesBound');

      // 处理饼图数据
      const provincesData = res.data.features.map((e: any) => {
        const adcode = e.properties.adcode;
        const brandDataInfo: any = brandDataList.value.find(
          (a: any) => parseInt(a.code) === adcode
        );
        const brandData: any[] = [];
        let _count = 0;
        if (brandDataInfo && brandDataInfo.brandMap) {
          for (const key in brandDataInfo.brandMap) {
            brandData.push({
              name: key,
              value: brandDataInfo.brandMap[key],
              label: e.properties.name,
              center: e.properties.center
            });
            brandData.forEach((e: any) => {
              e.list = JSON.parse(JSON.stringify(brandData));
            });
            _count = _count + brandDataInfo.brandMap[key];
          }
          e.properties.count = _count;
        } else {
          e.properties.count = _count;
        }
        return {
          name: e.properties.name,
          center: e.properties.center,
          data: brandData
        };
      });
      // 设置透明度
      const countList = res.data.features.map((e: any) => e.properties.count);
      const min = Math.min(...countList);
      const max = Math.max(...countList);
      res.data.features.forEach((e: any) => {
        const count = e.properties.count;
        const _opacity = min === max ? 0.2 : (count - min) / (max - min);
        e.properties.opacity = _opacity <= 0.2 ? 0.2 : _opacity;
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
      map.on('click', 'provincesBoundFill', handleProvincesFillClick);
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
      markerList.forEach((e: Marker) => {
        e && e.remove();
      });
      markerList.length = 0;
      provincesData.forEach(province => {
        const pieChart = createPieChart(province.data, province.name);

        const marker = new mapboxgl.Marker({ element: pieChart })
          .setLngLat(province.center) // 设置省的中心点
          .addTo(map);
        markerList.push(marker);
      });
      map.resize();
      loading.value = false;
    })
    .catch(e => {
      console.log(e);
      loading.value = false;
    });
};

// 省份下钻
const handleProvincesFillClick = (e: MapMouseEvent) => {
  try {
    loading.value = true;
    provinceCode.value = e.features[0].properties.adcode;
    location.value = e.features[0].properties.name;
    const _center = JSON.parse(e.features[0].properties.center);
    getBrandCount({
      brands: checkBrandList.value.map((e: any) => e.brandCode).join(','),
      provinceCode: provinceCode.value
    }).then(res => {
      const { code, data } = res;
      if (code === 200) {
        brandDataList.value = data;
        setProvincesBound(provinceCode.value);
        map.flyTo({
          center: _center,
          zoom: 7
        });
      }
    });
  } catch (error) {
    console.log(error);
  }
};

// 处理选中品牌数据
const handleCheckBrand = async (brandList: any) => {
  try {
    loading.value = true;
    checkBrandList.value = brandList;
    const { code, data } = await getBrandCount({
      brands: checkBrandList.value.map((e: any) => e.brandCode).join(','),
      provinceCode: provinceCode.value
    });
    if (code === 200) {
      brandDataList.value = data;
      setProvincesBound(provinceCode.value);
    }
  } catch (error) {
    console.log(error);
  }
};

// 下钻返回到全国
const handleBack = async () => {
  try {
    loading.value = true;
    const { code, data } = await getBrandCount({
      brands: checkBrandList.value.map((e: any) => e.brandCode).join(',')
    });
    if (code === 200) {
      brandDataList.value = data;
      setProvincesBound(0);
      map.flyTo({
        center: [113.84393575783025, 38.47761976177992],
        zoom: 4
      });
    }
  } catch (error) {
    console.log(error);
  }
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
    <div ref="mapContainerRef" v-loading="loading" class="map"></div>
    <BrandComparisonAnalysis
      v-model:visible="drawerVisible"
      @check-brand-list="handleCheckBrand"
      @back="handleBack"
    />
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
