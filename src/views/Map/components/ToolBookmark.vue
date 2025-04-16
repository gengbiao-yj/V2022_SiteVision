<!-- 标注书签 -->
<script setup lang="ts">
import { Position } from 'geojson';
import { CreateImgMarkerLayer, map } from '@/views/Map/utils';
// import { MapMouseEvent } from 'mapbox-gl';
import { saveUserBookmark, getUserBookmark } from '@/apis/user';
import { basicStore } from '@/pinia';

const props = defineProps({
  visible: {
    type: Boolean,
    default: () => false
  }
});
let bookmarkLayer: CreateImgMarkerLayer;
const filterFields = ref<string>('');
type Bookmark = {
  id: number;
  name: string;
  lngLat: Position;
  zoom: number;
};
const bookmarkList = ref<Bookmark[]>([]); // 创建标注图层
const userInfo = basicStore.getUserInfo();

onMounted(() => {
  getUserBookmark({
    userId: userInfo.userId
  }).then(res => {
    bookmarkList.value = res.data.map((e: any) => ({
      id: e.id,
      name: e.name,
      lngLat: [e.longitude, e.latitude],
      zoom: e.zoomLevel
    }));
  });
});
watch(
  () => props.visible,
  val => {
    if (!bookmarkLayer && val) {
      bookmarkLayer = new CreateImgMarkerLayer(
        'bookmarkLayer',
        {
          'icon-opacity': 1
        },
        require('@/assets/img/map/bookmark.png'), // 不指定图层统一icon，由点位 Feature 数据自定义icon
        0 // 0.1
      );
    }
    if (val) {
      bookmarkLayer.features = bookmarkList.value.map(a => ({
        type: 'Feature',
        properties: {
          id: a.id,
          avg: 10,
          layerType: 10,
          zoom: a.zoom
        },
        geometry: {
          type: 'Point',
          coordinates: a.lngLat
        }
      }));
      bookmarkLayer.changeFeatures();
    } else {
      bookmarkLayer.clearAllFeature();
    }
  }
);

// 点击跳转标签位置
const handleFlyToBookmark = (e: Bookmark) => {
  map.value.flyTo({
    center: e.lngLat,
    zoom: e.zoom || 15
  });
};

// 添加标签
const addBookmarkDialog = ref(false);
const addForm = ref({
  name: '',
  lngLat: [],
  zoom: 15
});

// const handleAddBookmark = () => {
//   map.value.setCursor('crosshair');
//   map.value.once('contextmenu', () => map.value.setCursor(''));
//   addForm.value.name = '';
//   map.value.once('click', (e: MapMouseEvent) => {
//     map.value.setCursor('');
//     addForm.value.lngLat = e.lngLat.toArray();
//     addForm.value.zoom = map.value.getZoom();
//     addBookmarkDialog.value = true;
//   });
// };

// 确认添加书签
const confirmAddBookmark = () => {
  // 书签不需要单击采集具体点，直接记录当前视窗的中心点
  addForm.value.lngLat = map.value.getCenter().toArray();
  addForm.value.zoom = map.value.getZoom();

  const id = Date.now();
  bookmarkList.value.push({
    name: addForm.value.name,
    lngLat: addForm.value.lngLat,
    zoom: addForm.value.zoom,
    id
  });
  addBookmarkDialog.value = false;
  bookmarkLayer.features.push({
    type: 'Feature',
    properties: {
      id,
      avg: 10,
      layerType: 10,
      zoom: addForm.value.zoom
    },
    geometry: {
      type: 'Point',
      coordinates: addForm.value.lngLat
    }
  });
  bookmarkLayer.changeFeatures();
  saveUserBookmark({
    list: bookmarkList.value.map(a => ({
      name: a.name,
      longitude: a.lngLat[0],
      latitude: a.lngLat[1],
      zoomLevel: a.zoom,
      userId: userInfo.userId
    })),
    userId: userInfo.userId
  }).finally(() => {
    addForm.value.name = '';
  });
};

// 删除标签
const handleDeleteBookmark = (e: Bookmark) => {
  bookmarkList.value = bookmarkList.value.filter(item => item.id !== e.id);
  bookmarkLayer.features = bookmarkLayer.features.filter(
    item => item.properties.id !== e.id
  );
  bookmarkLayer.changeFeatures();
  saveUserBookmark({
    list: bookmarkList.value.map(a => ({
      name: a.name,
      longitude: a.lngLat[0],
      latitude: a.lngLat[1],
      zoomLevel: a.zoom,
      userId: userInfo.userId
    })),
    userId: userInfo.userId
  });
};
</script>
<script lang="ts">
export default {
  name: 'ToolBookmark'
};
</script>

<template>
  <div class="bookmark-container">
    <el-input
      v-model="filterFields"
      size="small"
      prefix-icon="Search"
      placeholder="搜索"
    />
    <div class="bookmark-list">
      <div
        v-for="(e, i) in bookmarkList.filter(a =>
          a.name.includes(filterFields)
        )"
        :key="i"
        @click="handleFlyToBookmark(e)"
      >
        <el-tooltip effect="dark" :content="e.name" placement="top-start">
          <span>{{ e.name }}</span>
        </el-tooltip>
        <svg
          class="icon svg-16"
          aria-hidden="true"
          @click.stop="handleDeleteBookmark(e)"
        >
          <use href="#close-one-gddcimmp"></use>
        </svg>
      </div>
    </div>
    <el-input
      v-model="addForm.name"
      autocomplete="off"
      size="small"
      prefix-icon="EditPen"
      placeholder="新书签名称"
      style="margin-top: 6px"
      @keydown.enter="confirmAddBookmark"
    ></el-input>
    <el-divider style="margin: 10px 0" />
    <el-button size="small" style="width: 100%" @click="confirmAddBookmark"
      >添加书签</el-button
    >
    <!-- 书签名称 -->
    <el-dialog v-model="addBookmarkDialog" :show-close="false" width="400px">
      <template #header>
        <div class="dialog-header">
          <span>添加书签</span>
          <el-button
            size="small"
            style="margin-left: auto"
            @click="addBookmarkDialog = false"
            >关闭</el-button
          >
          <el-button size="small" type="primary" @click="confirmAddBookmark"
            >确认</el-button
          >
        </div>
      </template>
      <el-form ref="form" label-width="80px" size="small" label-position="left">
        <el-form-item label="书签名称">
          <el-input
            v-model="addForm.name"
            autocomplete="off"
            @keydown.enter="confirmAddBookmark"
          ></el-input>
        </el-form-item>
      </el-form>
    </el-dialog>
  </div>
</template>

<style scoped lang="scss">
.bookmark-container {
  width: 300px;
  padding: 10px 0;

  > .bookmark-list {
    max-height: 300px;
    overflow-y: auto;

    > div {
      border: 1px solid #dcdfe6;
      margin-top: 6px;
      border-radius: 3px;
      padding: 2px 5px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 14px;
      cursor: pointer;
      color: #666;

      &:hover {
        background-color: #f5f7fa;
      }
    }
  }

  .dialog-header {
    @include flex(row, flex-start, center);
  }
}
</style>
