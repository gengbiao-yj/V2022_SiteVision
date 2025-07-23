<!-- 系统设置- 品牌门店列表弹窗 -->
<script lang="ts" setup>
import { getBrandStoreList, delBrandStoreInfo } from '@/apis/user';
import SvTableBox from '@comps/PublicGlobal/SvTableBox.vue';
import { useI18n } from 'vue-i18n';
import { ElMessageBox } from 'element-plus';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  brandCode: {
    type: String,
    default: ''
  }
});

const emits = defineEmits(['update:visible']);

const _visible = computed({
  get() {
    return props.visible;
  },
  set(val) {
    emits('update:visible', val);
  }
});

watch(
  () => props.visible,
  (val: boolean) => {
    if (val) {
      searchTableData();
    }
  }
);
const { t: $t } = useI18n();
/*  数据列表
------------------------------------------------ */
const filterForm = reactive({
  keyWord: '' // 模糊查询
});
const currentPage = ref(1); // 当前页码
const pageSize = ref(15); // 每页数据量
const total = ref(0);
const loading = ref(false); // 加载动画
const tableData = reactive<Array<Dictionary>>([]); // 表格数据

// 查询列表数据
const searchTableData = async () => {
  try {
    loading.value = true;
    const res = await getBrandStoreList({
      brandCode: props.brandCode,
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
// 删除
const handleDelete = row => {
  ElMessageBox.confirm('是否删除此条信息？', $t('others.warning'), {
    confirmButtonText: $t('others.ok'),
    cancelButtonText: $t('others.cancel'),
    type: 'warning'
  }).then(() => {
    delBrandStoreInfo({
      brandCode: props.brandCode,
      dataId: row.ID
    }).then(res => {
      if (res.code === 200) {
        searchTableData();
      }
    });
  });
};

// 列表查询
const searchTable = () => {
  currentPage.value = 1;
  searchTableData();
};

// 表格列配置
const checkedTableColumn = reactive({
  value: [
    {
      id: 1,
      label: 'ID',
      fixed: false,
      minWidth: '',
      width: '90',
      prop: 'ID'
    },
    {
      id: 2,
      label: '门店名称',
      fixed: false,
      minWidth: '',
      width: '250px',
      prop: 'Name'
    },
    {
      id: 3,
      label: '省份',
      fixed: false,
      minWidth: '',
      width: '140px',
      prop: 'Def12'
    },
    {
      id: 4,
      label: '城市',
      fixed: false,
      minWidth: '',
      width: '140px',
      prop: 'Def14'
    },
    {
      id: 5,
      label: '区县',
      fixed: false,
      minWidth: '',
      width: '140px',
      prop: 'Def16'
    },
    {
      id: 6,
      label: '地址',
      fixed: false,
      minWidth: '',
      width: 'auto',
      prop: 'Address'
    }
  ]
});
const stripe = ref(false);
</script>
<script lang="ts">
export default {
  name: 'BrandList'
};
</script>

<template>
  <el-dialog
    v-model="_visible"
    append-to-body
    draggable
    width="1200px"
    :show-close="false"
  >
    <template #header>
      <div class="dialog-header">
        <span>品牌门店列表</span>
        <el-button
          size="small"
          style="margin-left: auto"
          type="primary"
          @click="_visible = false"
        >
          {{ $t(`btnSwitch.btnClose`) }}
        </el-button>
      </div>
    </template>
    <!-- 品牌门店列表 -->
    <sv-table-box v-loading="loading" style="margin-top: 0">
      <template #btnsBox>
        <div>
          <el-input
            v-model="filterForm.keyWord"
            placeholder=""
            prefix-icon="Search"
            style="width: 320px"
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
      </template>
      <template #toolsBox>
        <!-- 刷新 -->
        <el-tooltip
          effect="dark"
          :content="$t(`tooltip.refresh`)"
          placement="bottom-start"
        >
          <Refresh class="svg-18" @click="searchTable" />
        </el-tooltip>
      </template>
      <template #table>
        <el-table
          :data="tableData"
          height="500px"
          header-cell-class-name="table-header-cell"
          cell-class-name="table-cell"
          :stripe="stripe"
        >
          <el-table-column key="index" label="#" type="index" fixed="left" />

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
          <el-table-column label="操作" width="100">
            <template #default="scope">
              <el-button
                type="danger"
                icon="Delete"
                size="mini"
                @click="handleDelete(scope.row)"
              />
            </template>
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
</style>
