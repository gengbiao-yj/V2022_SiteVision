<!-- 系统设置- 账号管理 -->
<script lang="ts" setup>
import {
  getCustomerList,
  getCustomerAccountList,
  disableOrEnableCustomerAccount
} from '@/apis/user';
import SvTableBox from '@comps/PublicGlobal/SvTableBox.vue';
import { useI18n } from 'vue-i18n';
import { ElMessage } from 'element-plus';

const props = defineProps({
  cusNo: String,
  cusName: String
});

const { t: $t } = useI18n();
const currentPage = ref(1); // 当前页码
const pageSize = ref(15); // 每页数据量
const total = ref(0);
const loading = ref(false); // 加载动画
const tableData = reactive<Array<Dictionary>>([]); // 表格数据
const queryParams = ref<any>({});
const cusList = ref<any[]>([]);
const cusSearchIng = ref(false);

// 远程查询客户列表
const remoteMethod = async (query: string) => {
  try {
    cusSearchIng.value = true;
    const res = await getCustomerList({
      param: query,
      pageNum: '',
      pageSize: ''
    });
    if (res.code === 200) {
      cusList.value = res.data.data as any;
    }
  } finally {
    cusSearchIng.value = false;
  }
};

// 查询列表数据
const searchTableData = async () => {
  try {
    loading.value = true;
    queryParams.value.pageSize = pageSize.value;
    queryParams.value.pageNum = currentPage.value;
    const res = await getCustomerAccountList(queryParams.value);
    loading.value = false;
    if (res.code === 200) {
      tableData.length = 0;
      res.data.data.forEach((e: any) => tableData.push(e));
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
      label: '用户名',
      fixed: false,
      minWidth: '',
      width: '240',
      prop: 'loginName'
    },
    {
      id: 2,
      label: '姓名',
      fixed: false,
      minWidth: '',
      width: '240',
      prop: 'userName'
    },
    {
      id: 3,
      label: '手机号',
      fixed: false,
      minWidth: '',
      width: '140',
      prop: 'phone'
    },
    {
      id: 4,
      label: '客户名称',
      fixed: false,
      minWidth: '',
      width: '280',
      prop: 'cusName'
    },
    {
      id: 5,
      label: '创建时间',
      fixed: false,
      minWidth: '',
      width: '180',
      prop: 'createDate'
    },
    {
      id: 6,
      label: '状态',
      fixed: false,
      minWidth: '',
      width: '120',
      prop: 'statusName'
    },
    {
      id: 7,
      label: '是否管理账号',
      fixed: false,
      minWidth: '',
      width: '120',
      prop: 'isAdminAccount'
    }
  ]
});
const stripe = ref(false);

// 账号禁用、启用
const handleDisabled = (userId: number) => {
  disableOrEnableCustomerAccount({
    userId
  }).then(res => {
    if (res.code === 200) {
      searchTableData();
      ElMessage({
        type: 'success',
        message: $t('others.operationSuccess')
      });
    }
  });
};

/*  生命周期
------------------------------------------------ */
onBeforeMount(() => {
  // 数据查询
  console.log('props', props);
  if (props.cusNo && props.cusName) {
    queryParams.value.cusNo = props.cusNo;
    queryParams.value.cusName = props.cusName;
    cusList.value = [{ cusName: props.cusName, cusNo: props.cusNo }];
  }
  searchTableData();
});
</script>
<script lang="ts">
export default {
  name: 'AccountManagement'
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
    <el-form
      ref="editFormRef"
      :model="queryParams"
      label-width="100px"
      label-position="right"
      style="border-radius: 5px; background-color: white"
    >
      <el-row class="pd-t-10">
        <el-col :span="8">
          <el-form-item label="客户名称">
            <el-select
              v-model="queryParams.cusNo"
              clearable
              filterable
              remote
              reserve-keyword
              :remote-method="remoteMethod"
              :loading="cusSearchIng"
              style="width: 100%"
              @change="searchTableData"
            >
              <el-option
                v-for="item in cusList"
                :key="item.cusNo"
                :label="item.cusName"
                :value="item.cusNo"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="客户类型">
            <el-radio-group v-model="queryParams.cusType">
              <el-radio :label="''">全部</el-radio>
              <el-radio label="445002">正式</el-radio>
              <el-radio label="445001">试用</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="账号创建时间">
            <el-date-picker
              v-model="queryParams.startDate"
              clearable
              type="date"
              style="width: 46%"
              value-format="YYYY-MM-DD"
            />
            <span class="mg-l-5 mg-r-5">到</span>
            <el-date-picker
              v-model="queryParams.endDate"
              clearable
              type="date"
              style="width: 46%"
              value-format="YYYY-MM-DD"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="姓名">
            <el-input
              v-model="queryParams.userName"
              clearable
              placeholder=" "
            />
          </el-form-item>
        </el-col>
        <el-col :span="8" :offset="1">
          <el-button
            icon="Search"
            size="small"
            type="primary"
            @click="searchTableData"
            >查询</el-button
          >
        </el-col>
      </el-row>
    </el-form>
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
          height="calc(100% - 60px)"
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
          <el-table-column
            label="操作"
            width="auto"
            align="center"
            fixed="right"
          >
            <template #default="{ row }">
              <el-button
                :type="row.status === 1 ? 'danger' : 'success'"
                size="small"
                text
                @click="handleDisabled(row.userId)"
              >
                {{ row.status === 1 ? '禁用' : '启用' }}
              </el-button>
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
      height: calc(100vh - 165px);
    }
  }
}
</style>
