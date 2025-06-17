<script setup lang="ts">
import {
  dataTypeByTypeID,
  getConfigIndicatorListByBusiness,
  calculationConfigIndicator
} from '@/apis/user';
import { basicStore } from '@/pinia';
import { map, MapFlyTo } from '@/views/Map/utils';
import SvAreaTree from '@comps/PublicGlobal/SvAreaTree.vue';
import AdvancedFilter from '@/views/Map/DataAnalysis/BusinessPlanning/components/AdvancedFilter.vue';
import mapboxgl, { MapMouseEvent, Popup } from 'mapbox-gl';

const props = defineProps({
  collapse: {
    type: Boolean,
    default: false
  }
});
const _collapse = computed(() => props.collapse);
const userInfo = basicStore.getUserInfo();
const activeNames = ref(['1']);
const filterForm = ref({
  districtCode: '', // 地区代码
  districtName: '',
  businessData: '', // 商圈数据 461
  id: '', // 指标id
  districtCenter: [] // 区县中心点
});
const districtRef = ref();
const businessDataList = ref<Array<Dictionary>>([]); // 商圈数据列表
const configIndicatorList = ref<Array<any>>([]); // 指标配置列表
const activeName = ref('2');
const selectedIndicator = ref<any[]>([]);
const advancedFilterRef = ref<InstanceType<typeof AdvancedFilter>>();
const loading = ref(false);
const sourceId = 'indicatorSource';
const fillLayerId = 'indicatorFillLayer';
const borderLayerId = 'indicatorBorderLayer';
let mapboxPopup: Popup;

// 分析区域绑定区域值
const handleAreaSelected = (selectedCity, selectedCounty) => {
  filterForm.value.districtCode = selectedCounty.code;
  filterForm.value.districtName = selectedCounty.cnName;
  filterForm.value.districtCenter = JSON.parse(selectedCounty.geom);
  districtRef.value && districtRef.value.blur();
};

// 获取字典项
dataTypeByTypeID({
  typeID: '461' // 商圈数据
}).then(res => {
  if (res.code === 200) {
    businessDataList.value = res.data;
  }
});

// 商圈数据变更，获取对应指标列表
const handleBusinessChange = async (val: string) => {
  const { code, data } = await getConfigIndicatorListByBusiness({
    businessData: val,
    cusNo: userInfo.cusNo
  });
  if (code === 200) {
    configIndicatorList.value = data;
  }
};

// 选出指标
const handleSelectIndicator = (val: any) => {
  const _item = configIndicatorList.value.find((e: any) => e.id === val);
  _item && (selectedIndicator.value = _item.indicatorList);
};

// 清除计算条件
const handleResetFilter = () => {
  advancedFilterRef.value && advancedFilterRef.value.reset();
  selectedIndicator.value = [];
  filterForm.value = {
    districtCode: '', // 地区代码
    districtName: '',
    businessData: '', // 商圈数据 461
    id: '' // 指标id
  };
};

// 计算指标筛选出的geo数据
const handleCalculation = async () => {
  let _queryList;
  advancedFilterRef.value && (_queryList = advancedFilterRef.value.getData());
  loading.value = true;
  const { code, data } = await calculationConfigIndicator({
    indicatorId: filterForm.value.id,
    districtCode: filterForm.value.districtCode,
    queryList: _queryList
  }).finally(() => {
    loading.value = false;
  });
  if (code === 200) {
    MapFlyTo(14, filterForm.value.districtCenter);
    handleCreateLayer(data);
  }
};

// 创建图层
const handleCreateLayer = (data: any) => {
  // 先删除已有图层和数据源
  if (map.value && map.value.getLayer(fillLayerId)) {
    map.value.removeLayer(fillLayerId);
    map.value.removeLayer(borderLayerId);
    map.value.removeSource(sourceId);
  }
  mapboxPopup && mapboxPopup.remove();

  const colorStops = [
    // 橙红色色调
    // [0, 'rgba(255,255,229,0)'], // 0人（透明）
    [0, 'rgba(254,153,41,0.9)'], // 0人（透明）
    [100, 'rgba(255,247,188,0.6)'], // 极低密度
    [1000, 'rgba(254,227,145,0.7)'],
    [5000, 'rgba(254,196,79,0.8)'],
    [10000, 'rgba(254,153,41,0.9)'],
    [30000, 'rgba(236,112,20,0.9)'],
    [60000, 'rgba(204,76,2,0.9)'],
    [103785, 'rgba(153,52,4,0.9)'] // 最高密度
  ];

  const _data: any = {
    type: 'FeatureCollection',
    features: []
  };
  _data.features = data.map((e: any) => {
    const _geom = JSON.parse(e.Geom);
    delete e.Geom;
    return {
      type: 'Feature',
      properties: e,
      geometry: {
        type: 'Polygon',
        coordinates: _geom
      }
    };
  });
  map.value.addSource(sourceId, {
    type: 'geojson',
    data: _data
  });
  map.value.addLayer(
    {
      id: fillLayerId,
      type: 'fill',
      source: sourceId,
      paint: {
        'fill-color': {
          property: 'total', // 替换为你的数据属性名
          stops: colorStops,
          default: 'rgba(254,153,41,0.9)' // 默认颜色
        },
        'fill-opacity': 0.9,
        'fill-outline-color': 'rgba(255,255,255,0.3)'
      },
      minzoom: 3,
      maxzoom: 18
    },
    'backgroundLayer'
  );

  map.value.on('click', fillLayerId, (e: MapMouseEvent) => {
    let str = `<h4>数据</h4>`;
    for (const key in e.features[0].properties) {
      const item = JSON.parse(e.features[0].properties[key]);
      str = str + `<div>${item.name}: ${item.total}</div>`;
    }
    mapboxPopup = new mapboxgl.Popup()
      .setLngLat(e.lngLat) // 使用省的中心坐标
      .setHTML(str)
      .addTo(map.value);
  });

  map.value.addLayer(
    {
      id: borderLayerId,
      type: 'line',
      source: sourceId,
      paint: {
        'line-color': {
          property: 'total', // 替换为你的数据属性名
          stops: colorStops,
          default: 'rgba(147,147,147,0.9)' // 默认颜色
        },
        'line-width': 1
      },
      minzoom: 3,
      maxzoom: 18
    },
    'backgroundLayer'
  );
};

defineExpose({
  init() {
    activeNames.value = ['1'];
  },
  reset() {
    activeNames.value = ['1'];
    if (map.value && map.value.getLayer(fillLayerId)) {
      map.value.removeLayer(fillLayerId);
      map.value.removeLayer(borderLayerId);
      map.value.removeSource(sourceId);
    }
    mapboxPopup && mapboxPopup.remove();
  }
});
</script>
<script lang="ts">
export default {
  name: 'BusinessPlanning'
};
</script>

<template>
  <div v-show="_collapse" v-loading="loading" class="filter-container">
    <el-collapse v-model="activeNames">
      <el-collapse-item title="商圈推荐" name="1">
        <template #title>
          <div class="collapse-title">
            <svg class="icon svg-18" aria-hidden="true">
              <use href="#map-distance-ha3fg393"></use>
            </svg>
            <span>商圈推荐</span>
          </div>
        </template>
        <div class="collapse-content">
          <el-form
            :model="filterForm"
            label-width="100px"
            label-position="left"
            size="default"
          >
            <div class="config-card">
              <div class="config-card_header">
                <span>基本设置</span>
                <span>设置基本参数</span>
              </div>
              <el-form-item label="商圈数据">
                <el-select
                  v-model="filterForm.businessData"
                  style="width: 100%"
                  clearable
                  @change="handleBusinessChange"
                >
                  <el-option
                    v-for="(e, i) in businessDataList"
                    :key="i"
                    :label="e.typeName"
                    :value="e.dictCode"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="分析区域">
                <el-select
                  ref="districtRef"
                  v-model="filterForm.districtName"
                  style="width: 100%"
                >
                  <template #empty>
                    <sv-area-tree @selected="handleAreaSelected" />
                  </template>
                </el-select>
              </el-form-item>
              <el-form-item label="指标配置">
                <el-select
                  v-model="filterForm.id"
                  clearable
                  style="width: 100%"
                  @change="handleSelectIndicator"
                >
                  <el-option
                    v-for="(e, i) in configIndicatorList"
                    :key="i"
                    :label="e.name"
                    :value="e.id"
                  />
                </el-select>
              </el-form-item>
            </div>
            <div class="config-card">
              <div class="config-card_header">
                <span>过滤设置</span>
                <span>1.设置各项指标的数据范围</span>
                <span
                  >2.以下设置方式为互斥选项，切换到其中一种设置方式后，其他设置自动失效</span
                >
              </div>
              <el-tabs v-model="activeName">
                <el-tab-pane label="快捷过滤" name="1"></el-tab-pane>
                <el-tab-pane label="高级过滤" name="2">
                  <AdvancedFilter
                    ref="advancedFilterRef"
                    :indicator="selectedIndicator"
                  />
                </el-tab-pane>
              </el-tabs>
            </div>
          </el-form>
        </div>
        <div class="filter-btns">
          <el-button @click="handleResetFilter">清除</el-button>
          <el-button type="primary" @click="handleCalculation">计算</el-button>
        </div>
      </el-collapse-item>
    </el-collapse>
  </div>
</template>

<style scoped lang="scss">
.filter-container {
  position: fixed;
  top: 0;
  left: 115px;
  width: 380px;
  z-index: 2;

  &::v-deep {
    .el-collapse-item__header,
    .el-collapse-item__content {
      background-color: #f9f9f9;
    }
    .el-tree {
      border: 1px solid #dcdfe6;
      border-radius: 4px;
    }
  }

  .collapse-title {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    font-size: 16px;
    font-weight: 600;
    padding-left: 10px;

    > span {
      margin-left: 5px;
    }
  }

  .collapse-content {
    padding: 0 10px;
    height: calc(100vh - 80px);
    overflow-y: auto;
    position: relative;

    .config-card {
      margin-bottom: 20px;

      .config-card_header {
        @include flex(column, flex-start, flex-start);
        margin-bottom: 10px;
        > span:nth-child(1) {
          font-size: 14px;
          font-weight: 600;
          color: #303133;
        }
        > span:not(:nth-child(1)) {
          color: #a8a8a8;
          font-size: 12px;
        }
      }
    }
  }
  .filter-btns {
    @include flex(row, flex-end, center);
    padding: 10px 10px;
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    background-color: #fff;
    z-index: 3;
  }
}
</style>
