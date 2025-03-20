<script setup lang="ts">
import {
  CreateImgMarkerLayer,
  layerCollection,
  map,
  startZoom
} from '@/views/Map/utils';
import { inputtips } from '@/apis/amap';
import { storage } from '@/utils';
import { basicStore } from '@/pinia';
import { handleGetLayerData } from '@/apis/user';
import { MarkerOptions, Marker } from 'mapbox-gl';

const userInfo = basicStore.getUserInfo();
const activeName = ref(100);
const keyWord = ref(''); // 搜索关键字
const tabs = reactive([
  { label: '地址', value: 100 },
  { label: '行政区划', value: 101 },
  { label: '机会项目', value: 2 },
  { label: '门店', value: 3 },
  { label: '关注竞品', value: 1 },
  { label: '商圈', value: 4 }
]);
const list = reactive<any[]>([]); // 搜索出来的数据列表
const handleClick = () => {
  list.length = 0;
};

// 搜索数据
const searchTable = () => {
  const type = activeName.value;
  if (type === 100) {
    handleSearchAddress();
  } else if ([1, 2, 3].some(e => e === type)) {
    handleSearchPoint(type);
  }
};

// 搜索地址
const handleSearchAddress = async () => {
  const nw = map.value.getBounds().getNorthWest();
  const se = map.value.getBounds().getSouthEast();
  // const ne = map.value.getBounds().getNorthEast();
  // const sw = map.value.getBounds().getSouthWest();
  let latitude, minimumLatitude, longitude, minimumLongitude;
  latitude = Math.max(nw.lat, se.lat);
  minimumLatitude = Math.min(nw.lat, se.lat);
  longitude = Math.max(nw.lng, se.lng);
  minimumLongitude = Math.min(nw.lng, se.lng);
  const location = `${(longitude + minimumLongitude) / 2},${
    (latitude + minimumLatitude) / 2
  }`;
  const data = await inputtips(keyWord.value, 'all', location);
  const addressList = data.tips.map((e: any) => ({
    id: e.id,
    name: e.name,
    address: e.address,
    location: e.location.split(','),
    img: require('@/assets/img/map/dizhi.png'),
    sourceData: e
  }));
  list.length = 0;
  list.push(...addressList);
};

// 搜索点位（机会点、竞品、门店）
const handleSearchPoint = (type: number) => {
  const nw = map.value.getBounds().getNorthWest();
  const se = map.value.getBounds().getSouthEast();
  const ne = map.value.getBounds().getNorthEast();
  const sw = map.value.getBounds().getSouthWest();
  let latitude, minimumLatitude, longitude, minimumLongitude;
  latitude = Math.max(nw.lat, se.lat);
  minimumLatitude = Math.min(nw.lat, se.lat);
  longitude = Math.max(nw.lng, se.lng);
  minimumLongitude = Math.min(nw.lng, se.lng);

  const params = {
    latitude,
    longitude,
    minimumLatitude,
    minimumLongitude,
    type,
    name: keyWord.value,
    cusNo: userInfo.cusNo || '',
    geometry: `[[${nw.lng},${nw.lat}],[${ne.lng},${ne.lat}],[${se.lng},${se.lat}],[${sw.lng},${sw.lat}]]`,
    city: storage.getSession('currentPosition').value.city
  };

  handleGetLayerData(params).then(res => {
    const { code, data } = res;
    if (code === 200) {
      const pointList = data.map((e: any) => ({
        id: e.id,
        name: e.name,
        icon: `${type}${e.brandCode}`, // 根据品牌显示不同图标
        type: type,
        location: [e.longitude, e.latitude],
        sourceData: e,
        img: require('@/assets/img/map/dizhi.png')
      }));
      list.length = 0;
      list.push(...pointList);
    }
  });
};

// TODO:搜索商圈（多边形）

// 定位到具体的图层
const locationLayer = (data: any) => {
  const type: number = activeName.value;
  if ([1, 2, 3].some(e => e === type)) {
    locationPointLayer(data, type);
  } else if (type === 100) {
    locationAddressLayer(data, type);
  }
};

// 点位图层定位
const locationPointLayer = (a: any, type: number) => {
  const layerId = `layerID${type}${a.sourceData.brandCode}`;
  let layer = layerCollection[layerId];
  // 是否创建图层
  if (!layer) {
    layerCollection[layerId] = new CreateImgMarkerLayer(
      layerId,
      { 'icon-opacity': 1 },
      '', // 不指定图层统一icon，由点位 Feature 数据自定义icon
      0.5
    );
    map.value.on('mouseenter', [layerId], () => {
      map.value.setCursor('pointer');
    });
    map.value.on('mouseleave', [layerId], () => {
      map.value.setCursor('');
    });
  }
  // 更新图层数据
  layer = layerCollection[layerId];
  !layer.features && (layer.features = []);
  if (layer.features.every((e: any) => e.properties.id !== a.id)) {
    layer.features.push({
      type: 'Feature',
      properties: {
        id: a.id,
        name: a.name,
        avg: 10,
        icon: a.icon,
        type,
        popupTitle: ['', '关注竞品', '机会项目', '我的门店'][type],
        sourceData: a.sourceData
      },
      geometry: {
        type: 'Point',
        coordinates: a.location
      }
    });
    layer.changeFeatures();
  }
  // 地理位置定位
  updateZoomStatus(a.location);
};

// 地址图层定位
const locationAddresstips = [] as Array<Marker | null>; // 地址点位的tip集合 【【】】
const locationAddressLayer = (a: any, type: number) => {
  const layerId = 'layerIDLocationAddress';
  let layer = layerCollection[layerId];
  // 是否创建图层
  if (!layer) {
    layerCollection[layerId] = new CreateImgMarkerLayer(
      layerId,
      { 'icon-opacity': 1 },
      require('@/assets/img/map/dizhi.png'),
      1
    );
    map.value.on('mouseenter', [layerId], () => {
      map.value.setCursor('pointer');
    });
    map.value.on('mouseleave', [layerId], () => {
      map.value.setCursor('');
    });
  }

  // 更新图层数据
  layer = layerCollection[layerId];
  !layer.features && (layer.features = []);
  if (layer.features.every((e: any) => e.properties.id !== a.id)) {
    layer.features.push({
      type: 'Feature',
      properties: {
        id: a.id,
        name: a.name,
        avg: 10,
        type,
        sourceData: a.sourceData
      },
      geometry: {
        type: 'Point',
        coordinates: a.location
      }
    });
    layer.changeFeatures();

    // 创建删除图标
    let el: HTMLDivElement | null = document.createElement('div');
    el.setAttribute('class', 'measure-area-close font-13-500');
    el.innerText = `x`;
    const option: MarkerOptions = {
      element: el,
      anchor: 'top',
      offset: [0, 2]
    };
    const marker = new Marker(option).setLngLat(a.location).addTo(map.value);

    // 绑定删除事件
    const index = layer.features.length - 1;
    const delFunc = (event: Event) => {
      event.stopPropagation();
      locationAddresstips[index]!.remove();
      locationAddresstips.splice(index, 1, null);
      layer.clearIndexFeature(index);
      el?.removeEventListener('click', delFunc);
      el = null;
    };
    el.addEventListener('click', delFunc);
    locationAddresstips.push(marker);
  }

  // 地理位置定位
  updateZoomStatus(a.location);
};

// 定位并更新缩放状态
const updateZoomStatus = (location: [number, number]) => {
  map.value.flyTo({
    center: location,
    zoom: 14
  });
  startZoom.value = 14;
  document.getElementsByClassName('mapboxgl-ctrl-zoom')[0].innerHTML =
    '缩放级别:' + startZoom.value;
};
</script>
<script lang="ts">
export default {
  name: 'ToolFilter'
};
</script>

<template>
  <div>
    <el-tabs v-model="activeName" class="demo-tabs" @tab-click="handleClick">
      <el-tab-pane
        v-for="(e, i) in tabs"
        :key="i"
        :label="e.label"
        :name="e.value"
      ></el-tab-pane>
    </el-tabs>
    <el-input
      v-model="keyWord"
      placeholder=""
      prefix-icon="Search"
      style="width: 100%"
      size="small"
      @keydown.enter="searchTable"
    >
      <template #suffix>
        <transition name="upDown" mode="out-in" appear>
          <el-icon
            v-if="keyWord"
            class="el-input__icon cur-pointer"
            @click="keyWord = ''"
            ><CircleClose
          /></el-icon>
          <el-icon v-else class="el-input__icon"><EditPen /></el-icon>
        </transition>
      </template>
    </el-input>
    <div class="data-list-container">
      <div
        v-for="(e, i) in list"
        :key="i"
        class="data-item"
        @click="locationLayer(e)"
      >
        <el-image class="data-item-img" :src="e.img" />
        <div>{{ e.name }}</div>
      </div>
      <el-empty v-if="list.length === 0" image-size="100" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.data-list-container {
  height: 300px;
  overflow-y: auto;
  margin-top: 10px;
  //@include flex(column, flex-start, flex-start);

  .data-item {
    @include flex(row, flex-start, center);
    padding: 5px 5px;
    border-radius: 5px;

    .data-item-img {
      height: 25px;
      margin-right: 10px;
    }

    &:hover {
      background-color: #e3e3e3;
      cursor: pointer;
    }
  }
}
</style>
