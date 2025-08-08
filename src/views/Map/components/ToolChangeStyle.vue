<!-- 组件：地图切换 - 卫星路网图、矢量路网图 -->
<script setup lang="ts">
import { map, rasterSource } from '@/views/Map/utils';
import { AMAP, BASE_URL, urlKey } from '@/plugin/Axios/config';
import { recordUserLayers } from '@/apis/user';
import { basicStore } from '@/pinia';

const emits = defineEmits(['toolAccordion']);
const visibleStyleBox = ref(false); // 地图切换弹窗状态
defineExpose({
  visible: visibleStyleBox
});

const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL?.split('.cn/') as string[];
const fileUrl = `${baseURLArr[0]}.cn/`;
const userInfo = basicStore.getUserInfo();

// 关闭地图切换弹窗
const closeStyleBox = () => {
  visibleStyleBox.value = false;
};

// 展示底图切换弹窗
const showStyleBox = () => {
  visibleStyleBox.value = !visibleStyleBox.value;
  /**
   * 侧边工具展示与隐藏为手风琴效果，通知父组件关闭其他工具框
   *    底图切换【*,_】
   */
  emits('toolAccordion', 1);
};
const showBox = ref(false);

/**
 * 更换底图
 */
type AmapType = 'AMAP_VECTORNROAD' | 'AMAP_SATELLITE' | 'GEOQ_GREY';
const amapType = ref<AmapType>('AMAP_VECTORNROAD');
const changeStyle = (type: AmapType) => {
  // 地图切换
  amapType.value = type;
  const mapCodes = rasterSource.value.map(e => e.mapCode);
  mapCodes.forEach(e => {
    const showState = e === type ? 'visible' : 'none';
    map.value.setLayoutProperty(e, 'visibility', showState);
  });
  // 判断是否需要添加路网(针对卫星图)
  if (type === 'AMAP_SATELLITE') {
    map.value.addSource('roadLayer', {
      type: 'raster',
      tiles: [AMAP.AMAP_ROAD],
      tileSize: 256
    });
    map.value.addLayer({
      id: 'roadLayer',
      type: 'raster',
      paint: {
        'raster-opacity': 1.0,
        'raster-opacity-transition': {
          duration: 0
        },
        'raster-fade-duration': 5
      },
      source: 'roadLayer'
    });
    rasterSource.value.forEach(e => {
      if (e.mapCode === 'AMAP_SATELLITE') {
        e.roadSwitch = true;
      }
    });
  } else {
    if (map.value.getSource('roadLayer')) {
      map.value.removeLayer('roadLayer');
      map.value.removeSource('roadLayer');
    }
  }
  recordUserLayers({
    mapCode: type,
    userId: userInfo.userId
  });
};

// 切换路网开关
const changeRoadStyle = (val: boolean) => {
  if (val) {
    map.value.addSource('roadLayer', {
      type: 'raster',
      tiles: [AMAP.AMAP_ROAD],
      tileSize: 256
    });
    map.value.addLayer({
      id: 'roadLayer',
      type: 'raster',
      paint: {
        'raster-opacity': 1.0,
        'raster-opacity-transition': {
          duration: 0
        },
        'raster-fade-duration': 5
      },
      source: 'roadLayer'
    });
  } else {
    if (map.value.getSource('roadLayer')) {
      map.value.removeLayer('roadLayer');
      map.value.removeSource('roadLayer');
    }
  }
};

onMounted(() => {
  document.body.addEventListener('click', closeStyleBox);
  const ti = setTimeout(() => {
    showBox.value = true;
    clearTimeout(ti);
  }, 500);
});
onBeforeUnmount(() => {
  document.body.removeEventListener('click', closeStyleBox);
});
</script>
<script lang="ts">
export default {
  name: 'ToolChangeStyle'
};
</script>

<template>
  <el-tooltip effect="dark" content="切换地图" placement="left-start">
    <div
      v-show="showBox"
      class="tool-item-btn cur-pointer"
      @click.stop="showStyleBox"
    >
      <svg class="icon svg-20" aria-hidden="true">
        <use href="#layers"></use>
      </svg>
    </div>
  </el-tooltip>
  <transition name="fromLeft">
    <div v-show="visibleStyleBox" class="map-style-box right-bottom">
      <div
        v-for="(e, i) in rasterSource"
        :key="i"
        :style="{ borderColor: amapType === e.mapCode ? '#137ace' : '#fff' }"
      >
        <img
          class="cur-pointer"
          :src="fileUrl + e.imageUrl"
          @click.stop="changeStyle(e.mapCode)"
        />
        <div
          v-if="e.mapCode === 'AMAP_SATELLITE'"
          class="road-switch"
          @click.stop
        >
          <el-switch
            v-show="amapType === 'AMAP_SATELLITE'"
            v-model="e.roadSwitch"
            inline-prompt
            active-text="路网"
            inactive-text="路网"
            size="small"
            style="--el-switch-on-color: #137ace; --el-switch-off-color: #888"
            width="50px"
            @change="changeRoadStyle"
          />
        </div>
        <!-- 底图名称 -->
        <div
          class="map-name"
          :style="{
            backgroundColor:
              amapType === e.mapCode ? '#137ace' : 'rgba(19, 122, 206, 0.65)'
          }"
        >
          {{ e.mapName }}
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped lang="scss">
@import 'style';
.tool-item-btn {
  right: 10px;
  bottom: 45px;
  left: unset !important;
  background: #fff !important;
  color: var(--primary-color);
  border: 1px solid #d5d5d5;
}
.map-style-box {
  //$bgc: rgba(0, 0, 0, 0.38);
  $bgc: hsla(0, 0%, 100%, 0.9);
  @include box-size(auto, 140px);
  @include pseudo-element-striangle(12px, $bgc);
  @include flex(row, flex-start, center);
  position: fixed;
  right: 60px;
  bottom: 45px;
  background: $bgc;
  border-radius: 5px;
  padding: 0 8px;
  box-shadow: 0px 0px 5px 2px #a6a6a6;
  z-index: 3;

  > div {
    margin-right: 8px;
    position: relative;
    box-sizing: border-box;
    border: 2px solid #fff;
    width: 125px;
    height: 125px;
    border-radius: 5px;
    overflow: hidden;

    img {
      width: 125px;
      height: 125px;
    }

    .road-switch {
      position: absolute;
      top: 1px;
      left: 1px;
      padding: 0 5px;
      background-color: white;
      border-radius: 3px;
    }

    .map-name {
      position: absolute;
      bottom: 0;
      width: 100%;
      height: 25px;
      line-height: 25px;
      text-align: center;
      background-color: rgba(19, 122, 206, 0.5);
      //border-bottom-left-radius: 5px;
      //border-bottom-right-radius: 5px;
      color: #eee;
      font-size: 14px;
    }

    &:last-child {
      margin-right: 0;
    }
  }
}
</style>
