<!-- 系统设置- 客户管理 -->
<script lang="ts" setup>
import {
  getAllCategory,
  getBrandList,
  getCategoryListByCode
} from '@/apis/user';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
});
const emits = defineEmits(['update:visible', 'checkList']);

const location = inject('location');
const _visible = computed({
  get: () => props.visible,
  set: val => {
    emits('update:visible', val);
  }
});
const { t: $t } = useI18n();
const filterForm = reactive({
  keyWord: '' // 模糊查询
});
const loading = ref(false); // 加载动画
const tableData = reactive<Array<Dictionary>>([]); // 表格数据
const busCodeList = ref<DictionaryItem[]>([]);
const busTypeList = ref<DictionaryItem[]>([]);
const industryCode = ref('');
const categoryCode = ref('');

// 查询列表数据
const searchTableData = async () => {
  try {
    loading.value = true;
    const res = await getBrandList({
      industryCode: industryCode.value,
      categoryCode: categoryCode.value
    });
    loading.value = false;
    if (res.code === 200) {
      tableData.length = 0;
      res.data.forEach((e: any) => tableData.push(e));
    }
  } catch (error) {
    loading.value = false;
    console.log(error);
  }
};

// 按钮查询
const searchTable = () => {
  searchTableData();
};

// 表格列配置
const checkedTableColumn = reactive({
  value: [
    {
      id: 1,
      label: '品牌',
      fixed: 'left',
      minWidth: '',
      width: 'auto',
      prop: 'cnName'
    },
    {
      id: 2,
      label: '行业',
      fixed: 'left',
      minWidth: '',
      width: '140',
      prop: 'industryName'
    },
    {
      id: 3,
      label: '类别',
      fixed: false,
      minWidth: '',
      width: '140',
      prop: 'categoryName'
    },
    {
      id: 4,
      label: '门店数量',
      fixed: false,
      minWidth: '',
      width: '120',
      prop: 'count'
    },
    {
      id: 5,
      label: '覆盖城市',
      fixed: false,
      minWidth: '',
      width: '120',
      prop: 'createDate'
    },
    {
      id: 8,
      label: '开店情况',
      fixed: false,
      minWidth: '',
      width: '150',
      prop: 'createDate'
    }
  ]
});
const stripe = ref(false);

const handleChangeBuscode = () => {
  categoryCode.value = '';
  searchTableData();
};

const handleChangeBusType = () => {
  searchTableData();
};

// 确认选择
const handleConfirmCheck = () => {
  const list = tableData.filter((e: any) => e.selected);
  emits('checkList', JSON.parse(JSON.stringify(list)));
  _visible.value = false;
};

onBeforeMount(() => {
  // 数据查询
  searchTableData();
  getAllCategory().then(res => {
    if (res.code === 200) {
      busTypeList.value = res.data.two;
    }
  });
  getCategoryListByCode().then(res => {
    if (res.code === 200) {
      busCodeList.value = res.data;
    }
  });
});
</script>
<script lang="ts">
export default {
  name: 'BrandFilter'
};
</script>

<template>
  <el-dialog
    v-model="_visible"
    append-to-body
    draggable
    width="1366px"
    :show-close="false"
  >
    <template #header>
      <div class="dialog-header">
        <span>选择品牌</span>
        <el-button
          type="primary"
          size="small"
          style="margin-left: auto"
          @click="handleConfirmCheck"
        >
          确 认
        </el-button>
        <el-button size="small" type="danger" @click="_visible = false">
          关 闭
        </el-button>
      </div>
    </template>
    <div class="filter-row">
      <div class="filter-label">
        <svg class="icon svg-20" aria-hidden="true" style="color: #f5a623">
          <use href="#local-two"></use>
        </svg>
        <span>{{ location ? location : '全国' }}</span>
      </div>
      <el-button size="small">门店总数排行</el-button>
      <el-input
        placeholder=""
        prefix-icon="Search"
        style="width: 320px; margin-left: auto"
        size="small"
        @keydown.enter="searchTable"
      >
        <template #suffix>
          <transition name="upDown" mode="out-in" appear>
            <el-icon
              v-if="filterForm.keyWord"
              class="el-input__icon cur-pointer"
              @click="filterForm.keyWord = ''"
              ><CircleClose
            /></el-icon>
            <el-icon v-else class="el-input__icon"><EditPen /></el-icon>
          </transition>
        </template>
      </el-input>
    </div>
    <div class="filter-row">
      <div class="filter-label">
        <span>行业</span>
      </div>
      <el-select
        v-model="industryCode"
        clearable
        filterable
        style="width: 320px"
        size="small"
        @change="handleChangeBuscode"
      >
        <el-option label="全部" :value="''" />
        <el-option
          v-for="(e, i) in busCodeList"
          :key="i"
          :label="e.name"
          :value="e.code"
        />
      </el-select>
      <div class="filter-label" style="margin-left: 20px">
        <span>类别</span>
      </div>
      <el-select
        v-model="categoryCode"
        clearable
        filterable
        style="width: 320px"
        size="small"
        @change="handleChangeBusType"
      >
        <el-option label="全部" :value="''" />
        <el-option
          v-for="(e, i) in busTypeList"
          v-show="!industryCode || industryCode === e.parentCode"
          :key="i"
          :label="e.name"
          :value="e.code"
        />
      </el-select>
    </div>
    <div
      v-loading="loading"
      class="list-root"
      element-loading-background="rgba(100,100,100,0.4)"
      :element-loading-text="$t(`others.load`)"
    >
      <sv-table-box>
        <template #toolsBox>
          <!-- 刷新 -->
          <el-tooltip
            effect="dark"
            :content="$t(`tooltip.refresh`)"
            placement="bottom-start"
          >
            <Refresh class="svg-18" @click="searchTable" />
          </el-tooltip>
          <!-- 斑马纹-->
          <el-tooltip
            effect="dark"
            :content="$t(`tooltip.stripe`)"
            placement="bottom-start"
          >
            <div style="display: flex; align-items: center">
              <svg
                class="icon svg-18 cur-pointer"
                aria-hidden="true"
                @click="stripe = !stripe"
              >
                <use href="#icon-stripe"></use>
              </svg>
            </div>
          </el-tooltip>
        </template>
        <template #table>
          <el-table
            :data="tableData"
            height="500"
            header-cell-class-name="table-header-cell"
            cell-class-name="table-cell"
            :stripe="stripe"
          >
            <el-table-column
              key="index"
              label="排名"
              width="60"
              type="index"
              align="center"
              fixed="left"
            />
            <el-table-column
              v-for="(item, i) in checkedTableColumn.value"
              :key="i"
              :prop="item.prop"
              :label="item.label"
              :width="item.width"
              :fixed="item.fixed"
              :min-width="item.minWidth"
              show-overflow-tooltip
            >
              <template #default="scope">
                <span>
                  {{ scope.row[item.prop] }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="加入对比" width="120" align="center">
              <template #default="{ row }">
                <el-switch v-model="row.selected" size="small" />
              </template>
            </el-table-column>
          </el-table>
        </template>
      </sv-table-box>
    </div>
  </el-dialog>
</template>

<style lang="scss" scoped>
.list-root {
  @include box-size(100%, 100%);
  flex: 1;
  position: relative;
  background-color: #f1f1f1;

  &::v-deep {
    .table-box {
      margin-top: 0 !important;
    }

    .table-pagination {
      height: 0 !important;
    }
  }
}

.filter-row {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  margin-bottom: 10px;
  width: 100%;
  overflow-x: auto;

  .filter-label {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 100px;
  }
}
</style>
