<script setup lang="ts">
import { generateColorBand } from '@/utils';
import {
  dataTypeByTypeID,
  getConfigIndicatorListByBusiness,
  calculationConfigIndicator,
  calculationIndicatorInfo
} from '@/apis/user';
import { basicStore } from '@/pinia';
import { map, MapFlyTo } from '@/views/Map/utils';
import SvAreaTree from '@comps/PublicGlobal/SvAreaTree.vue';
import AdvancedFilter from '@/views/Map/DataAnalysis/BusinessPlanning/components/AdvancedFilter.vue';
import mapboxgl, { MapMouseEvent, Popup } from 'mapbox-gl';
import CreateIndicator from '@/views/Map/DataAnalysis/BusinessPlanning/components/CreateIndicator.vue';
import FastFilter from '@/views/Map/DataAnalysis/BusinessPlanning/components/FastFilter.vue';
import Ribbon from '@/views/Map/DataAnalysis/BusinessPlanning/components/Ribbon.vue';
import type { ElSelect } from 'element-plus';
import SvDrawer from '@comps/PublicGlobal/SvDrawer.vue';
import CardDataStatistics from '@/views/Map/DataAnalysis/BusinessPlanning/components/CardDataStatistics.vue';
import CardTopAnalysis from '@/views/Map/DataAnalysis/BusinessPlanning/components/CardTopAnalysis.vue';
import CardLevelProportion from '@/views/Map/DataAnalysis/BusinessPlanning/components/CardLevelProportion.vue';
import CardTopComparsion from '@/views/Map/DataAnalysis/BusinessPlanning/components/CardTopComparsion.vue';
import { calculateCenter } from '@/utils';
import type { FormInstance } from 'element-plus';
import { createBusinessPopupEditor } from '@/views/Map/DataAnalysis/BusinessPlanning/components/PopupEditor';
import { App } from 'vue';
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
  districtCenter: [], // 区县中心点
  classification: '464001', // 分级方式
  number: 4, //  分级段落数量
  ribbon: 'rgb(255,80,80)', // 色带基础色
  borderStyle: 'solid', // 边框样式
  borderWidth: '1', // 边框粗细
  ranking: 10, // 排名数量（默认展示前十）
  isGlobalIndicator: 2 // 数据范围 1-全国指标 2-区域指标
});
const districtRef = ref();
const businessDataList = ref<Array<Dictionary>>([]); // 商圈数据列表
const colorList = ref<Array<Dictionary>>([]); // 色带基础色列表
const classificationList = ref<Array<Dictionary>>([]); // 分级方式列表
const configIndicatorList = ref<Array<any>>([]); // 指标配置列表
const activeName = ref('1');
const selectedIndicator = ref<any[]>([]);
const advancedFilterRef = ref<InstanceType<typeof AdvancedFilter>>();
const fastFilterRef = ref<InstanceType<typeof FastFilter>>();
const cardTopAnalysisRef = ref<InstanceType<typeof CardTopAnalysis>>();
const borderStyleSelectRef = ref<InstanceType<typeof ElSelect>>();
const ribbonSelectRef = ref<InstanceType<typeof ElSelect>>();
const loading = ref(false);
const sourceId = 'indicatorSource';
const fillLayerId = 'indicatorFillLayer';
const borderLayerId = 'indicatorBorderLayer';
let mapboxPopup: Popup;
const DASH_PATTERNS = [
  { label: '实线', value: [], code: 'solid' },
  { label: '虚线', value: [5, 3], code: 'dashed' },
  { label: '点划线', value: [5, 3, 1, 3], code: 'dashDot' }
];
const selectedRibbon = ref<any[]>([
  {
    def1: 'rgb(255,80,80)',
    def2: '65',
    def3: '0.35',
    def4: '0.25'
  }
]);
const calculationResult = ref<any[]>([]); // 计算结果
const resultVisible = ref(false);
const filterFormRef = ref<FormInstance>();
const rules = reactive({
  districtCode: [
    {
      required: true,
      message: '请填选信息',
      trigger: 'blur'
    }
  ],
  businessData: [
    {
      required: true,
      message: '请填选信息',
      trigger: 'blur'
    }
  ],
  id: [
    {
      required: true,
      message: '请填选信息',
      trigger: 'blur'
    }
  ],
  classification: [
    {
      required: true,
      message: '请填选信息',
      trigger: 'blur'
    }
  ],
  number: [
    {
      required: true,
      message: '请填选信息',
      trigger: 'blur'
    }
  ],
  ribbon: [
    {
      required: true,
      message: '请填选信息',
      trigger: 'blur'
    }
  ],
  borderStyle: [
    {
      required: true,
      message: '请填选信息',
      trigger: 'blur'
    }
  ],
  borderWidth: [
    {
      required: true,
      message: '请填选信息',
      trigger: 'blur'
    }
  ],
  ranking: [
    {
      required: true,
      message: '请填选信息',
      trigger: 'blur'
    }
  ]
});
const { BusinessPopupEditor } = createBusinessPopupEditor();
const popupApp = ref<App | null>(null);

// 分析区域绑定区域值
const handleAreaSelected = (selectedCity, selectedCounty) => {
  filterForm.value.districtCode = selectedCounty.code;
  filterForm.value.districtName = selectedCounty.cnName;
  filterForm.value.districtCenter = JSON.parse(selectedCounty.geom);
  districtRef.value && districtRef.value.blur();
};

// 获取字典项
dataTypeByTypeID({
  typeID: '461,463,464' // 商圈数据、色带基础色列表、分级方式
}).then(res => {
  if (res.code === 200) {
    businessDataList.value = res.data['461'];
    colorList.value = res.data['463'];
    classificationList.value = res.data['464'];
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

// 监听商圈、区域、指标，三者选定后计算区域内不规则图形
watch(
  [() => filterForm.value.id, () => filterForm.value.districtCode],
  async (val: any) => {
    if (Array.isArray(val) && val.length === 2 && val[0] && val[1]) {
      loading.value = true;
      const { code, data } = await calculationConfigIndicator({
        indicatorId: val[0],
        districtCode: val[1]
      }).finally(() => {
        loading.value = false;
      });

      if (code === 200 && data) {
        const list = [];
        for (const key in data) {
          list.push(data[key]);
        }
        selectedIndicator.value = list;
      }
    }
  }
);

// 清除计算条件
const handleResetFilter = () => {
  advancedFilterRef.value && advancedFilterRef.value.reset();
  fastFilterRef.value && fastFilterRef.value.reset();
  selectedIndicator.value = [];
  filterForm.value = {
    districtCode: '', // 地区代码
    districtName: '',
    businessData: '', // 商圈数据 461
    id: '', // 指标id
    districtCenter: [],
    classification: '464001', // 分级方式
    number: 4, //  分级段落数量
    ribbon: 'rgb(255,80,80)', // 色带基础色
    borderStyle: 'solid', // 边框样式
    borderWidth: '1',
    ranking: 10, // 排名数量（默认展示前十）
    isGlobalIndicator: 2
  };
  if (map.value && map.value.getLayer(fillLayerId)) {
    map.value.removeLayer(fillLayerId);
    map.value.removeLayer(borderLayerId);
    map.value.removeSource(sourceId);
  }
  cardTopAnalysisRef.value && cardTopAnalysisRef.value.reset();
  resultVisible.value = false;
};

// 计算指标筛选出的geo数据
const handleCalculation = async () => {
  if (!filterFormRef.value) return;
  await filterFormRef.value.validate(async (valid, fields) => {
    if (valid) {
      let _queryList;
      activeName.value === '2' &&
        advancedFilterRef.value &&
        (_queryList = advancedFilterRef.value.getData());
      activeName.value === '1' &&
        fastFilterRef.value &&
        (_queryList = fastFilterRef.value.getData());
      loading.value = true;
      const { code, data } = await calculationIndicatorInfo({
        indicatorId: filterForm.value.id,
        districtCode: filterForm.value.districtCode,
        queryList: _queryList,
        segments: filterForm.value.number + '',
        isGlobalIndicator: filterForm.value.isGlobalIndicator
      }).finally(() => {
        loading.value = false;
      });
      if (code === 200) {
        MapFlyTo(12, filterForm.value.districtCenter);
        handleCreateLayer(data);
        calculationResult.value = data;
      }
    }
  });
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

  const _data: any = {
    type: 'FeatureCollection',
    features: []
  };
  const _color = selectedRibbon.value[0];
  let colors = generateColorBand(_color.def1, filterForm.value.number, {
    hueRange: _color.def2,
    satChange: _color.def3,
    lumChange: _color.def4,
    alphaRange: [
      // 1 / filterForm.value.number <= 0.2 ? 0.5 : 1 / filterForm.value.number,
      0.3, 1
    ]
  });
  colors = colors.reverse();
  _data.features = data.map((e: any, i) => {
    const _geom = JSON.parse(e.Geom);
    e.center = calculateCenter(_geom[0]);
    delete e.Geom;
    e.color = colors[e.level - 1];
    e.ranking = i + 1 > parseInt(filterForm.value.ranking) ? 0 : i + 1;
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
  const _borderWidth = parseInt(filterForm.value.borderWidth) || 0;
  map.value.addLayer(
    {
      id: fillLayerId,
      type: 'fill',
      source: sourceId,
      paint: {
        'fill-color': ['get', 'color'],
        'fill-outline-color': _borderWidth >= 1 ? 'rgb(0,0,0)' : 'rgba(0,0,0,0)'
      },
      minzoom: 10,
      maxzoom: 18
    },
    'backgroundLayer'
  );

  map.value.on('click', fillLayerId, (e: MapMouseEvent) => {
    const properties = e.features[0].properties;
    const ranking =
      properties.ranking > 0 ? 'Top' + properties.ranking + '-' : '';
    const level = properties.level;
    const sumScore = properties.sumScore;
    const id = properties.id;

    popupApp.value?.unmount();
    const container = document.createElement('div');
    popupApp.value = createApp(BusinessPopupEditor, {
      id,
      level,
      sumScore,
      properties,
      ranking,
      excludeKeys: ['id', 'level', 'sumScore', 'color', 'ranking', 'center']
    });
    popupApp.value.mount(container);

    mapboxPopup = new mapboxgl.Popup()
      .setLngLat(e.lngLat) // 使用省的中心坐标
      .setDOMContent(container)
      .addTo(map.value);
  });

  const _borderStyleItem = DASH_PATTERNS.find(
    (e: any) => e.code === filterForm.value.borderStyle
  );
  const _borderStyle = _borderStyleItem ? _borderStyleItem.value : [];
  map.value.addLayer(
    {
      id: borderLayerId,
      type: 'line',
      source: sourceId,
      paint: {
        'line-color': _borderWidth >= 1 ? 'rgb(0,0,0)' : 'rgba(0,0,0,0)',
        'line-width': _borderWidth,
        'line-dasharray': _borderStyle
      },
      minzoom: 10,
      maxzoom: 18
    },
    fillLayerId
  );
  resultVisible.value = true;
};

// 新增指标成功，更新指标列表数据，以及选中指标项
const handleAddIndicator = (data: any) => {
  if (data.id) {
    filterForm.value.id = data.id;
    configIndicatorList.value.push(data);
  }
};

// 样式设置-触发线型选择框
const handleBorderStyleClick = () => {
  borderStyleSelectRef.value?.focus(); // 先获取焦点
  borderStyleSelectRef.value?.toggleMenu(); // 手动触发下拉菜单
};

// 色带变更
const handleRibbonChange = (e: any) => {
  filterForm.value.ribbon = e.def1;
  ribbonSelectRef.value?.blur();
  selectedRibbon.value = [e];
};

// 样式设置-触发色带选择框
const handleRibbonClick = () => {
  ribbonSelectRef.value?.focus(); // 先获取焦点
  ribbonSelectRef.value?.toggleMenu(); // 手动触发下拉菜单
};

defineExpose({
  init() {
    activeNames.value = ['1'];
    activeName.value = '1';
    resultVisible.value = false;
  },
  reset() {
    activeNames.value = ['1'];
    activeName.value = '1';
    if (map.value && map.value.getLayer(fillLayerId)) {
      map.value.removeLayer(fillLayerId);
      map.value.removeLayer(borderLayerId);
      map.value.removeSource(sourceId);
    }
    cardTopAnalysisRef.value && cardTopAnalysisRef.value.reset();
    mapboxPopup && mapboxPopup.remove();
    resultVisible.value = false;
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
            ref="filterFormRef"
            :model="filterForm"
            label-width="105px"
            label-position="left"
            :rules="rules"
            size="default"
          >
            <!-- 基本设置 -->
            <div class="config-card">
              <div class="config-card_header">
                <span>基本设置</span>
                <span>设置基本参数</span>
              </div>
              <el-form-item label="商圈数据" prop="businessData">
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
              <el-form-item label="指标配置" prop="id">
                <el-select
                  v-model="filterForm.id"
                  clearable
                  style="width: 100%"
                  @clear="selectedIndicator = []"
                >
                  <template #empty>
                    <CreateIndicator
                      :business="filterForm.businessData"
                      @confirm="handleAddIndicator"
                    />
                  </template>
                  <CreateIndicator
                    :business="filterForm.businessData"
                    @confirm="handleAddIndicator"
                  />
                  <el-option
                    v-for="(e, i) in configIndicatorList"
                    :key="i"
                    :label="e.name"
                    :value="e.id"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="分析区域" prop="districtCode">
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
              <el-form-item label="数据范围">
                <el-switch
                  v-model="filterForm.isGlobalIndicator"
                  :active-value="1"
                  :inactive-value="2"
                  active-text="全国指标"
                  inactive-text="区域指标"
                />
              </el-form-item>
            </div>
            <!-- 过滤设置 -->
            <div class="config-card">
              <div class="config-card_header">
                <span>过滤设置</span>
                <span>1.设置各项指标的数据范围</span>
                <span
                  >2.以下设置方式为互斥选项，切换到其中一种设置方式后，其他设置自动失效</span
                >
              </div>
              <el-tabs v-model="activeName">
                <el-tab-pane label="快捷过滤" name="1">
                  <FastFilter
                    ref="fastFilterRef"
                    :indicator="selectedIndicator"
                    :is-global-indicator="filterForm.isGlobalIndicator"
                  />
                </el-tab-pane>
                <el-tab-pane label="高级过滤" name="2">
                  <AdvancedFilter
                    ref="advancedFilterRef"
                    :indicator="selectedIndicator"
                  />
                </el-tab-pane>
              </el-tabs>
            </div>
            <!-- 样式设置 -->
            <div class="config-card">
              <div class="config-card_header">
                <span>样式设置</span>
                <span>1.设置展示效果</span>
              </div>
              <el-form-item label="分级/数量" prop="number">
                <el-select
                  v-model="filterForm.classification"
                  style="width: calc(100% - 65px)"
                  clearable
                >
                  <el-option
                    v-for="(e, i) in classificationList"
                    :key="i"
                    :label="e.typeName"
                    :value="e.dictCode"
                  />
                </el-select>
                <el-input
                  v-model="filterForm.number"
                  style="width: 65px"
                  type="number"
                  :min="1"
                />
              </el-form-item>
              <el-form-item label="色带" prop="ribbon">
                <Ribbon
                  :color-list="selectedRibbon"
                  :number="filterForm.number"
                  style="
                    position: absolute;
                    left: 5px;
                    top: 4px;
                    z-index: 2;
                    cursor: pointer;
                    padding: 0;
                    background-color: #fff;
                    width: 200px;
                  "
                  @click="handleRibbonClick"
                />
                <el-select
                  ref="ribbonSelectRef"
                  v-model="filterForm.ribbon"
                  style="width: 100%"
                  clearable
                  @clear="selectedRibbon = []"
                >
                  <template #empty>
                    <Ribbon
                      :color-list="colorList"
                      :number="filterForm.number"
                      @change="handleRibbonChange"
                    />
                  </template>
                </el-select>
              </el-form-item>
              <el-form-item label="边框" prop="borderStyle">
                <el-image
                  :src="
                    require(`@/assets/img/map/${
                      filterForm.borderStyle
                        ? filterForm.borderStyle
                        : 'emptySelect'
                    }.png`)
                  "
                  style="
                    position: absolute;
                    left: 5px;
                    top: 4px;
                    z-index: 2;
                    line-height: 22px;
                    cursor: pointer;
                  "
                  @click="handleBorderStyleClick"
                />
                <el-select
                  ref="borderStyleSelectRef"
                  v-model="filterForm.borderStyle"
                  style="width: calc(100% - 65px)"
                  clearable
                >
                  <el-option
                    v-for="(item, i) in DASH_PATTERNS"
                    :key="i"
                    :label="item.label"
                    :value="item.code"
                  >
                    <el-image
                      :src="require(`@/assets/img/map/${item.code}.png`)"
                      style="margin-top: 6px"
                    />
                  </el-option>
                </el-select>
                <el-input
                  v-model="filterForm.borderWidth"
                  type="number"
                  style="width: 65px"
                  :min="0"
                  :max="20"
                  placeholder="粗细"
                />
              </el-form-item>
              <el-form-item label="排名(Top)" prop="ranking">
                <el-input
                  v-model="filterForm.ranking"
                  type="number"
                  :min="0"
                  :max="20"
                />
              </el-form-item>
            </div>
          </el-form>
        </div>
        <div class="filter-btns">
          <el-button @click="handleResetFilter">清除</el-button>
          <el-button type="primary" @click="handleCalculation">计算</el-button>
        </div>
      </el-collapse-item>
    </el-collapse>
    <SvDrawer
      v-model="resultVisible"
      title="推荐结果"
      style="padding-right: 0; padding-left: 0"
      :width="450"
    >
      <div style="max-height: calc(100vh - 80px); overflow-y: auto">
        <CardDataStatistics :data="calculationResult" />
        <CardTopAnalysis
          ref="cardTopAnalysisRef"
          :data="calculationResult"
          :ranking="filterForm.ranking"
        />
        <CardLevelProportion
          :data="calculationResult"
          :number="filterForm.number"
          :color-list="selectedRibbon"
        />
        <CardTopComparsion
          :data="calculationResult"
          :exclude-keys="[
            'id',
            'level',
            'sumScore',
            'color',
            'ranking',
            'center'
          ]"
          :ranking="filterForm.ranking"
        />
      </div>
    </SvDrawer>
  </div>
</template>

<style scoped lang="scss">
.filter-container {
  position: fixed;
  top: 0;
  left: 110px;
  width: 380px;
  z-index: 2;

  &::v-deep {
    .el-collapse-item__header,
    .el-collapse-item__content {
      background-color: #f9f9f9;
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

      &:last-child {
        margin-bottom: 50px;
      }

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
