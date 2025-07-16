<!-- 客户设置- 日志列表 -->
<script lang="ts" setup>
import { getUserOperateList } from '@/apis/user';
import { basicStore } from '@/pinia';
import SvTableBox from '@comps/PublicGlobal/SvTableBox.vue';
import { useI18n } from 'vue-i18n';

const { t: $t } = useI18n();
const userInfo = basicStore.getUserInfo();

const filterForm = reactive({
  keyWord: '' // 模糊查询
});
const currentPage = ref(1); // 当前页码
const pageSize = ref(20); // 每页数据量
const total = ref(0);
const loading = ref(false); // 加载动画
const tableData = reactive<Array<any>>([]); // 表格数据

// 查询列表数据
const searchTableData = async () => {
  try {
    loading.value = true;
    const res = await getUserOperateList({
      cusNo: userInfo.cusNo || '',
      param: filterForm.keyWord,
      pageSize: pageSize.value,
      pageNum: currentPage.value,
      isAdmin: userInfo.isAdmin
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

/*  列表功能
------------------------------------------------ */
const tableRoot = ref(); // 表格容器实例，用于全屏

// 表格列配置
const checkedTableColumn = reactive({
  value: [
    {
      id: 1,
      label: '页面',
      fixed: false,
      minWidth: '',
      width: '240',
      prop: 'pageName'
    },
    {
      id: 2,
      label: '页面编码',
      fixed: false,
      minWidth: '',
      width: '240',
      prop: 'pageCode'
    },
    {
      id: 3,
      label: '操作类型',
      fixed: false,
      minWidth: '',
      width: '240',
      prop: 'operateType'
    },
    {
      id: 4,
      label: '操作人',
      fixed: false,
      minWidth: '',
      width: '240',
      prop: 'userName'
    },
    {
      id: 5,
      label: '操作时间',
      fixed: false,
      minWidth: '',
      width: '240',
      prop: 'operateTime'
    }
  ]
});
const stripe = ref(false);

// 数据查询
searchTableData();
</script>
<script lang="ts">
export default {
  name: 'LogList'
};
</script>

<template>
  <div
    ref="tableRoot"
    v-loading="loading"
    class="list-root"
    element-loading-background="rgba(100,100,100,0.4)"
    :element-loading-text="$t(`others.load`)"
  >
    <sv-table-box>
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
        <!-- 全屏 -->
        <sv-full-screen :instance="tableRoot" />
        <!-- 列表设置 -->
        <sv-table-column-option
          v-model:tableColumn="checkedTableColumn.value"
        />
      </template>
      <template #table>
        <el-table
          :data="tableData"
          height="calc(100% - 60px)"
          header-cell-class-name="table-header-cell"
          cell-class-name="table-cell"
          :stripe="stripe"
        >
          <el-table-column key="index" label="#" type="index" fixed="left" />

          <el-table-column
            v-for="(item, i) in checkedTableColumn.value"
            :key="i"
            align="center"
            :prop="item.prop"
            :label="item.label"
            :width="item.width"
            :fixed="item.fixed"
            :min-width="item.minWidth"
            show-overflow-tooltip
          >
            <template #default="scope">
              <svg
                v-if="item.id === 9"
                class="icon svg-24 cur-pointer"
                aria-hidden="true"
              >
                <use href="#icon-local"></use>
              </svg>
              <span>
                {{ scope.row[item.prop] }}
              </span>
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
  </div>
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
