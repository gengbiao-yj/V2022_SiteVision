<!-- 系统设置- 客户管理 -->
<script lang="ts" setup>
import { getDistList, getCustDistList } from '@/apis/user';
import { basicStore } from '@/pinia';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
});
const emits = defineEmits(['update:visible']);
const _visible = computed({
  get: () => props.visible,
  set: val => {
    emits('update:visible', val);
  }
});
const { t: $t } = useI18n();
const userInfo = basicStore.getUserInfo();
const filterForm = reactive({
  keyWord: '' // 模糊查询
});
const currentPage = ref(1); // 当前页码
const pageSize = ref(15); // 每页数据量
const total = ref(0);
const loading = ref(false); // 加载动画
const tableData = reactive<Array<Dictionary>>([]); // 表格数据
const custDistList = ref<Array<Dictionary>>([]); // 表格数据

// 查询列表数据
const searchTableData = async () => {
  try {
    loading.value = true;
    const res = await getDistList({
      cusNo: userInfo.cusNo || '',
      param: filterForm.keyWord,
      pageSize: pageSize.value,
      pageNum: currentPage.value
    });
    loading.value = false;
    if (res.code === 200) {
      tableData.length = 0;
      res.data.data.forEach((e: Dictionary) => tableData.push(e));
      total.value = res.data.total;
    }
  } catch (error) {
    loading.value = false;
    console.log(error);
  }
};

// 按钮查询
const searchTable = () => {
  currentPage.value = 1;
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
      width: '240',
      prop: 'name'
    },
    {
      id: 2,
      label: '行业',
      fixed: 'left',
      minWidth: '',
      width: '140',
      prop: 'statusName'
    },
    {
      id: 3,
      label: '类别',
      fixed: false,
      minWidth: '',
      width: '140',
      prop: 'joinCodeName'
    },
    {
      id: 4,
      label: '门店数量',
      fixed: false,
      minWidth: '',
      width: '120',
      prop: 'creator'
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
      id: 6,
      label: '近30天开店',
      fixed: false,
      minWidth: '',
      width: '120',
      prop: 'createDate'
    },
    {
      id: 7,
      label: '近30天下线',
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
/*  生命周期
------------------------------------------------ */
onBeforeMount(() => {
  // 数据查询
  searchTableData();

  getCustDistList({
    cusNo: userInfo.cusNo || ''
  }).then(e => {
    if (e.code === 200) {
      custDistList.value = e.data;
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
        <el-button type="primary" size="small" style="margin-left: auto">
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
        <span>全国</span>
      </div>
      <el-button>门店总数排行</el-button>
      <el-button>近30天开店排行</el-button>
      <el-button>近30天下限排行</el-button>
      <el-input
        placeholder=""
        prefix-icon="Search"
        style="width: 320px; margin-left: auto"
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
      <el-button size="small">全部</el-button>
      <el-button size="small">餐饮</el-button>
      <el-button size="small">零售</el-button>
      <el-button size="small">休闲娱乐</el-button>
      <el-button size="small">住宿</el-button>
      <el-button size="small">教育培训</el-button>
      <el-button size="small">骑车</el-button>
    </div>
    <div class="filter-row">
      <div class="filter-label">
        <span>类别</span>
      </div>
      <el-button size="small">全部</el-button>
      <el-button size="small">中餐</el-button>
      <el-button size="small">休闲餐饮</el-button>
      <el-button size="small">咖啡</el-button>
      <el-button size="small">小吃快餐</el-button>
      <el-button size="small">新茶饮</el-button>
      <el-button size="small">日本料理</el-button>
      <el-button size="small">火锅干锅</el-button>
      <el-button size="small">西餐</el-button>
      <el-button size="small">面包甜点</el-button>
      <el-button size="small">便利店</el-button>
      <el-button size="small">卫浴</el-button>
      <el-button size="small">奢侈品牌</el-button>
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
            <el-table-column label="加入对比" width="150" align="center">
              <el-button
                type="success"
                icon="Plus"
                circle
                plain
                size="small"
              ></el-button>
            </el-table-column>
          </el-table>
        </template>
        <template #pagination>
          <sv-table-pagination
            v-model:currentPage="currentPage"
            v-model:pageSize="pageSize"
            :total="total"
            :page-size-option="[5, 10, 15, 20]"
            @change="searchTableData"
          />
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
  }
}

.filter-row {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  margin-bottom: 10px;

  .filter-label {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 100px;
  }
}
</style>
