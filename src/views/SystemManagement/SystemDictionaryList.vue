<!-- 系统设置- 数据字典列表 -->
<script lang="ts" setup>
import { getDataTypeList, delDataType, saveDataType } from '@/apis/user';
import SvTableBox from '@comps/PublicGlobal/SvTableBox.vue';
import { ElMessageBox, ElMessage } from 'element-plus';
import { useI18n } from 'vue-i18n';
import type { Ref } from 'vue';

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
    const res = await getDataTypeList({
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

/*  列表功能
------------------------------------------------ */
const tableRoot = ref(); // 表格容器实例，用于全屏

// 表格列配置
const checkedTableColumn = reactive({
  value: [
    {
      id: 1,
      label: '字典名',
      fixed: false,
      minWidth: '',
      width: 'auto',
      prop: 'remark'
    },
    {
      id: 1,
      label: '字典编号',
      fixed: false,
      minWidth: '',
      width: '100px',
      prop: 'typeId'
    },
    {
      id: 2,
      label: '状态',
      fixed: false,
      minWidth: '',
      width: 'auto',
      prop: 'statusName'
    },
    {
      id: 3,
      label: '字典项名称',
      fixed: false,
      minWidth: '',
      width: 'auto',
      prop: 'typeName'
    },
    {
      id: 1,
      label: '字典编码',
      fixed: false,
      minWidth: '',
      width: '100px',
      prop: 'dictCode'
    },
    {
      id: 5,
      label: '创建时间',
      fixed: false,
      minWidth: '',
      width: 'auto',
      prop: 'createDate'
    }
  ]
});
const stripe = ref(false);

// 编辑字典
const editRow = ref({}) as Ref<Dictionary>;
const isEdit = ref(false);
const editDialog = ref(false);
const handleEdit = (row: Dictionary) => {
  editRow.value = JSON.parse(JSON.stringify(row));
  isEdit.value = true;
  editDialog.value = true;
};
const handleAdd = () => {
  editRow.value = {
    id: 0,
    typeId: 0,
    dictCode: '',
    typeName: '',
    typeEnName: null,
    sortNo: 1,
    remark: '',
    def1: null,
    def2: null,
    def3: null,
    status: 1,
    parentTypeID: null,
    parentDictCode: null,
    layerList: null,
    count: null,
    poiDataList: null
  };
  isEdit.value = false;
  editDialog.value = true;
};

const handleConfirmEdit = () => {
  editRow.value.statusName = editRow.value.status === 1 ? '正常' : '禁用';
  saveDataType(editRow.value).then(res => {
    if (res.code === 200) {
      editDialog.value = false;
      searchTableData();
      ElMessage({
        type: 'success',
        message: $t('others.operationSuccess')
      });
    }
  });
};

// 删除字典
const handleDelete = (row: Dictionary) => {
  ElMessageBox.confirm($t('others.confirmDisabledeRow'), $t('others.warning'), {
    confirmButtonText: $t('others.ok'),
    cancelButtonText: $t('others.cancel'),
    type: 'warning'
  })
    .then(async () => {
      const res = await delDataType({
        dataId: row.id
      });
      if (res.code === 200) {
        searchTableData();
        ElMessage({
          type: 'success',
          message: $t('others.deletionCompletion')
        });
      }
    })
    .catch(e => {
      ElMessage({
        type: 'info',
        message: $t('others.operationCancel')
      });
    });
};

/*  生命周期
------------------------------------------------ */
onBeforeMount(() => {
  // 数据查询
  searchTableData();
});
</script>
<script lang="ts">
export default {
  name: 'SystemDictionaryList'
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
          <el-button
            v-btnAuth="['Dictionary', 'Create']"
            class="mg-l-10 mg-b-2"
            size="small"
            @click="handleAdd"
          >
            <template #icon>
              <Search />
            </template>
            {{ $t(`btnSwitch.btnAdd`) }}
          </el-button>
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
          <el-table-column label="操作" width="auto" align="center">
            <template #default="{ row, $index }">
              <el-button
                v-btnAuth="['Dictionary', 'Edit']"
                type="warning"
                size="small"
                icon="Edit"
                @click="handleEdit(row, $index)"
              >
              </el-button>
              <el-button
                v-btnAuth="['Dictionary', 'Delete']"
                type="danger"
                size="small"
                icon="Delete"
                @click="handleDelete(row, $index)"
              >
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
    <!-- 编辑弹窗，渲染到body -->
    <el-dialog
      v-model="editDialog"
      append-to-body
      draggable
      width="650px"
      :show-close="false"
    >
      <template #header>
        <div class="dialog-header">
          <span>{{
            isEdit
              ? $t(`enterpriseSet.editDictionary`)
              : $t(`enterpriseSet.addDictionary`)
          }}</span>
          <el-button
            size="small"
            style="margin-left: auto"
            @click="editDialog = false"
          >
            {{ $t(`others.cancel`) }}
          </el-button>
          <el-button type="primary" size="small" @click="handleConfirmEdit">
            {{ $t(`others.ok`) }}
          </el-button>
        </div>
      </template>
      <!-- 编辑表单 -->
      <el-form
        ref="editFormRef"
        :model="editRow"
        label-width="120px"
        label-position="left"
      >
        <el-form-item label="字典名称">
          <el-input v-model="editRow.remark" placeholder=" " />
        </el-form-item>
        <el-form-item label="字典编号">
          <el-input v-model="editRow.typeId" placeholder=" " type="number" />
        </el-form-item>
        <el-form-item label="字典项名称">
          <el-input v-model="editRow.typeName" placeholder=" " />
        </el-form-item>
        <el-form-item label="字典项英文名称">
          <el-input v-model="editRow.typeEnName" placeholder=" " />
        </el-form-item>
        <el-form-item label="字典项编码">
          <el-input v-model="editRow.dictCode" placeholder=" " type="number" />
        </el-form-item>
        <el-form-item v-show="true" label="def1-def4">
          <el-input v-model="editRow.def1" placeholder=" " />
          <el-input v-model="editRow.def2" placeholder=" " />
          <el-input v-model="editRow.def3" placeholder=" " />
          <el-input v-model="editRow.def4" placeholder=" " />
        </el-form-item>
        <el-form-item label="排序">
          <el-input v-model="editRow.sortNo" placeholder=" " type="number" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="editRow.status"
            active-text="正常"
            inactive-text="禁用"
            :active-value="1"
            :inactive-value="0"
          />
        </el-form-item>
      </el-form>
    </el-dialog>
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
