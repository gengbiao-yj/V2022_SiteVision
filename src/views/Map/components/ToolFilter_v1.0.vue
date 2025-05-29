<script setup lang="ts">
import {
  CreateImgMarkerLayer,
  layerCollection,
  map,
  startZoom,
  layerInfoFeature,
  layerInfoDrawer,
  MPLayerInfoDrawer,
  CreateFillLayer,
  CreateLineLayer
} from '@/views/Map/utils';
import { getSearchConfig } from '@/apis/user';
import { inputtips } from '@/apis/amap';
import { basicStore } from '@/pinia';
import { handleGetLayerData } from '@/apis/user';
import { MarkerOptions, Marker } from 'mapbox-gl';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import { calculateCenter } from '@/utils';
import { busOn } from '@/utils/hooks';

const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL.split('.cn/');
const fileUrl = `${baseURLArr[0]}.cn/`;
const userInfo = basicStore.getUserInfo();
const activeName = ref(1000000);
const keyWord = ref(''); // 搜索关键字
const tabs = reactive<SearchConfig[]>([]);
const list = reactive<any[]>([]); // 搜索出来的数据列表
const handleClick = () => {
  list.length = 0;
};
// 获取搜索配置数据
const handleGetSearchConfig = () => {
  getSearchConfig({
    cusNo: userInfo.cusNo || ''
  }).then(res => {
    const { code, data } = res;
    if (code === 200) {
      tabs.length = 0;
      tabs.push(...data);
    }
  });
};
handleGetSearchConfig();

// 搜索数据
const loading = ref(false);
const searchTable = () => {
  const id = activeName.value;
  if (id === 1000000) {
    handleSearchAddress();
  } else if ([1000000, 2000000].some(e => e !== id)) {
    const group = tabs.find((e: SearchConfig) => e.id === id);
    group && handleFilterSearchGroupByLayerType(group);
  }
};
// 图层信息点击查看后，若执行删除，则删除搜索列表内对应数据
busOn('layerFeaturesItemDel', (id: any) => {
  const i = list.findIndex((e: any) => e.id === id);
  if (i !== -1) {
    list.splice(i, 1);
  }
});

// 处理搜索群组下属图层类型，安类型分别获取数据
const handleFilterSearchGroupByLayerType = (group: SearchConfig) => {
  const layerList = group.layerList
    .reduce((acc: any, cur: any) => {
      if (cur.layerType === 10) {
        // 点位图层
        !acc[0] && (acc[0] = []);
        acc[0].push(cur);
      } else if (cur.layerType === 20) {
        // 线段图层
        !acc[1] && (acc[1] = []);
        acc[1].push(cur);
      } else if (cur.layerType === 30) {
        // 面多边形图层
        !acc[2] && (acc[2] = []);
        acc[2].push(cur);
      }
      return acc;
    }, [])
    .filter((e: any) => !!e);
  if (layerList[0].length > 0) {
    const layerIds = layerList[0].map((e: any) => e.id).join(',');
    handleSearchLayer(layerIds);
  }
};

// 搜索地址
const handleSearchAddress = async () => {
  loading.value = true;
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
  const data = await inputtips(keyWord.value, 'all', location).finally(() => {
    loading.value = false;
  });
  const addressList = data.tips.map((e: any) => ({
    id: e.id,
    name: e.name,
    address: e.address,
    location: e.location.split(','),
    layerType: 1000000,
    img: require('@/assets/img/map/dizhi.png'),
    sourceData: e
  }));
  list.length = 0;
  list.push(...addressList);
};

// 搜索图层
const handleSearchLayer = (layerId: string) => {
  loading.value = true;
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
    // geometry: `[[${nw.lng},${nw.lat}],[${ne.lng},${ne.lat}],[${se.lng},${se.lat}],[${sw.lng},${sw.lat}]]`,
    layerIds: layerId
  };

  handleGetLayerData(params)
    .then(res => {
      const { code, data } = res;
      if (code === 200) {
        const pointList = data.map((e: any) => ({
          id: e.ID,
          name: e.Name,
          icon: fileUrl + e.icon,
          layerId: e.layerId + '',
          layerType: e.layerType,
          borderColor: e.borderColor, // 填充图层- 边框颜色
          borderLine: e.borderLine, // 填充图层- 边框线型
          borderThickness: e.borderThickness, // 填充图层- 边框线宽
          fillColor: e.fillColor, // 填充图层- 填充颜色
          location: [e.Longitude, e.Latitude], // 中心点
          sourceData: e
        }));
        list.length = 0;
        list.push(...pointList);
      }
    })
    .finally(() => {
      loading.value = false;
    });
};

// 定位到具体的图层
const locationLayer = (data: any) => {
  const type: number = data.layerType;
  if (type === 10) {
    locationPointLayer(data);
  } else if (type === 1000000) {
    locationAddressLayer(data, type);
  } else if (type === 30) {
    locationPolygonLayer(data);
  }
};

// 点位图层定位
const locationPointLayer = (a: any) => {
  const layerId = a.layerId;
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
    // 点击打开点位详情弹窗
    map.value.on('click', layerId, (e: any) => {
      layerInfoFeature.value = e.features[0];
      !layerInfoDrawer.value && (layerInfoDrawer.value = true);
      MPLayerInfoDrawer.value = false; // 关闭点位标记，点位信息录入抽屉
    });
  }
  // 更新图层数据
  layer = layerCollection[layerId];
  !layer.features && (layer.features = []);
  // 地理位置定位
  updateZoomStatus(a.location);
  map.value.once('zoomend', () => {
    if (layer.features.every((e: any) => e.properties.id !== a.id)) {
      layer.features.push({
        type: 'Feature',
        properties: {
          id: a.id,
          layerId,
          avg: 10,
          icon: a.layerId,
          layerType: a.layerType,
          sourceData: a.sourceData
        },
        geometry: {
          type: 'Point',
          coordinates: a.location
        }
      });
      layer.changeFeatures();
    }
  });
};

// 多边形填充图层定位
const locationPolygonLayer = (a: any) => {
  const layerId = a.layerId;
  let layer = layerCollection[layerId];
  // 是否创建图层
  if (!layer) {
    layerCollection[layerId] = new CreateFillLayer(
      layerId,
      {
        'fill-color': a.fillColor || '#ff0000'
      },
      'backgroundLayer'
    );
    layerCollection[layerId + 'line'] = new CreateLineLayer(
      layerId + 'line',
      {
        'line-color': a.borderColor || '#ff0000',
        'line-width': a.borderThickness || 1,
        'line-dasharray': [5, a.borderLine === 'line' ? 0 : 5]
      },
      'backgroundLayer'
    );

    map.value.on('mouseenter', [layerId], () => {
      map.value.setCursor('pointer');
    });
    map.value.on('mouseleave', [layerId], () => {
      map.value.setCursor('');
    });
    // 点击打开点位详情弹窗
    map.value.on('click', layerId, (e: any) => {
      const centerPoint = calculateCenter(
        e.features[0].geometry.coordinates[0]
      ) as any;
      layerInfoFeature.value = e.features[0];
      layerInfoFeature.value.properties.centerPoint = centerPoint;
      !layerInfoDrawer.value && (layerInfoDrawer.value = true);
      MPLayerInfoDrawer.value = false; // 关闭标记，图层信息录入抽屉
    });
  }
  // 更新图层数据
  !layerCollection[layerId].features &&
    (layerCollection[layerId].features = []);
  // 地理位置定位
  updateZoomStatus(a.location);

  map.value.once('zoomend', () => {
    if (
      layerCollection[layerId].features.every(
        (e: any) => e.properties.id !== a.id
      )
    ) {
      layerCollection[layerId].features.push({
        type: 'Feature',
        properties: {
          id: a.id,
          layerId,
          avg: 10,
          layerType: a.layerType,
          sourceData: a.sourceData
        },
        geometry: {
          type: 'Polygon',
          coordinates: a.sourceData.location
            ? JSON.parse(a.sourceData.location)
            : []
        }
      });
      layerCollection[layerId + 'line'].features.push({
        type: 'Feature',
        properties: {
          id: a.id,
          layerId,
          avg: 10,
          layerType: a.layerType,
          sourceData: a.sourceData
        },
        geometry: {
          type: 'Polygon',
          coordinates: a.sourceData.location
            ? JSON.parse(a.sourceData.location)
            : []
        }
      });
      layerCollection[layerId]?.changeFeatures();
      layerCollection[layerId + 'line']?.changeFeatures();
    }
  });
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
  // 地理位置定位
  updateZoomStatus(a.location);

  map.value.once('zoomend', () => {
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
  });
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
        :label="e.groupName"
        :name="e.id"
      ></el-tab-pane>
    </el-tabs>
    <el-input
      v-model="keyWord"
      placeholder="回车搜索"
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
      <template #prefix>
        <el-icon class="el-input__icon cur-pointer" @click="searchTable"
          ><Search
        /></el-icon>
      </template>
    </el-input>
    <div v-loading="loading" class="data-list-container">
      <div
        v-for="(e, i) in list"
        :key="i"
        class="data-item"
        @click="locationLayer(e)"
      >
        <!-- 点位图层图标 -->
        <el-image
          v-if="e.layerType === 10"
          class="data-item-img"
          :src="e.icon"
        />
        <!-- 多边形图层，填充示意 -->
        <div
          v-else-if="e.layerType === 30"
          class="fill-layer"
          :style="{
            border: `${e.borderLine === 'line' ? 'solid' : 'dashed'} ${
              e.borderThickness
            }px ${e.borderColor}`,
            backgroundColor: e.fillColor
          }"
        ></div>
        <div class="data-item-font">{{ e.name }}</div>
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
      height: 30px;
      margin-right: 10px;
    }

    > .fill-layer {
      width: 30px;
      height: 30px;
      margin-right: 10px;
      border-radius: 50%;
    }

    .data-item-font {
      font-size: 15px;
      color: #333;
    }

    &:hover {
      background-color: #f1f1f1;
      cursor: pointer;
    }
  }
}
</style>
