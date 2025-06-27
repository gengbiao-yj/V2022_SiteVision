<!-- 企业设置- 数据字典数据列表 -->
<script lang="ts" setup>
import {
  getCustDistList,
  getCustDistItemList,
  saveCustDistItemInfo,
  delCustDistItem
} from '@/apis/user';
import { basicStore } from '@/pinia';
import SvTableBox from '@comps/PublicGlobal/SvTableBox.vue';
import { ElMessageBox, ElMessage } from 'element-plus';
import { useI18n } from 'vue-i18n';
import type { Ref } from 'vue';

const { t: $t } = useI18n();
const userInfo = basicStore.getUserInfo();
/*  数据列表
------------------------------------------------ */
const loading = ref(false); // 加载动画
const tableData = reactive<Array<DictionaryItem>>([]); // 表格数据
const dictionaryTypeList = reactive<Array<Dictionary>>([]);
const activeTab = ref('');
const keyWord = ref('');

// 查询数据字典列表
const handleGetDictionaryList = async () => {
  try {
    loading.value = true;
    const res = await getCustDistList({
      cusNo: userInfo.cusNo || ''
    });
    loading.value = false;
    if (res.code === 200) {
      dictionaryTypeList.length = 0;
      dictionaryTypeList.push(...res.data);
      activeTab.value = dictionaryTypeList[0].code;
    }
  } catch (error) {
    loading.value = false;
    console.log(error);
  }
};
handleGetDictionaryList();

// 查询数据字典具体字典项
const currentTypeCode = ref('');
const currentJoinCode = ref('');
const searchTableData = async (typeCode: string, joinCode: string) => {
  try {
    currentTypeCode.value = typeCode;
    currentJoinCode.value = joinCode;
    loading.value = true;
    const { code, data } = await getCustDistItemList({
      cusNo: userInfo.cusNo || '',
      typeCode,
      joinCode,
      param: keyWord.value
    });
    loading.value = false;
    if (code === 200) {
      tableData.length = 0;
      data.forEach((e: DictionaryItem) => tableData.push(e));
    }
  } catch (error) {
    loading.value = false;
    console.log(error);
  }
};

const handelTabChange = (e: string) => {
  const item = dictionaryTypeList.find(a => a.code === e);
  item && searchTableData(item.code, item.joinCode);
};

/*  列表功能
------------------------------------------------ */
const tableRoot = ref(); // 表格容器实例，用于全屏

// 表格列配置
const checkedTableColumn = reactive({
  value: [
    {
      id: 1,
      label: '名称',
      fixed: false,
      minWidth: '',
      width: '200',
      prop: 'typeName'
    },
    {
      id: 2,
      label: '编码',
      fixed: false,
      minWidth: '',
      width: '140',
      prop: 'dictCode'
    },
    {
      id: 3,
      label: '排序号',
      fixed: false,
      minWidth: '',
      width: '120',
      prop: 'sortNo'
    },
    {
      id: 4,
      label: '状态',
      fixed: false,
      minWidth: '',
      width: '140',
      prop: 'statusName'
    },
    {
      id: 5,
      label: '关联上级',
      fixed: false,
      minWidth: '',
      width: '150',
      prop: 'joinCodeName'
    },
    {
      id: 6,
      label: '备注',
      fixed: false,
      minWidth: '',
      width: '300',
      prop: 'remark'
    },
    {
      id: 7,
      label: '创建时间',
      fixed: false,
      minWidth: '',
      width: '200',
      prop: 'createDate'
    }
  ]
});
const stripe = ref(false);

// 编辑字典
const dictionaryName = ref('');
const editRow = ref({}) as Ref<DictionaryItem>;
const isEdit = ref(false);
const editDialog = ref(false);
const custDistList = ref<Array<DictionaryItem>>([]); // 表格数据
const handleEdit = async (row: any) => {
  const dictionary = activeTab.value;
  const item = dictionaryTypeList.find(a => a.code === dictionary);
  if (item) {
    dictionaryName.value = item.name;
  }

  editRow.value = JSON.parse(JSON.stringify(row));
  editRow.value.joinCode = editRow.value.joinCode
    ? editRow.value.joinCode.split(',')
    : [];
  const { code, data } = await getCustDistItemList({
    cusNo: userInfo.cusNo || '',
    typeCode: currentJoinCode.value,
    joinCode: '',
    param: ''
  });
  if (code === 200) {
    custDistList.value = data;
    isEdit.value = true;
    editDialog.value = true;
  }
};
const handleAdd = async () => {
  const dictionary = activeTab.value;
  const item = dictionaryTypeList.find(a => a.code === dictionary);
  if (item) {
    dictionaryName.value = item.name;
  }

  editRow.value = {
    cusNo: userInfo.cusNo || '',
    dictCode: '',
    id: 0,
    joinCode: [],
    joinCodeName: '',
    remark: '',
    sortNo: 1,
    status: 1,
    statusName: '可用',
    typeCode: currentTypeCode.value,
    typeEnName: '',
    typeName: ''
  } as DictionaryItem;
  const { code, data } = await getCustDistItemList({
    cusNo: userInfo.cusNo || '',
    typeCode: currentJoinCode.value,
    joinCode: '',
    param: ''
  });
  if (code === 200) {
    custDistList.value = data;
    isEdit.value = false;
    editDialog.value = true;
  }
};

const handleConfirmEdit = () => {
  editRow.value.statusName = editRow.value.status === 1 ? '可用' : '禁用';
  editRow.value.joinCode = editRow.value.joinCode.join(',');
  saveCustDistItemInfo(editRow.value).then(res => {
    if (res.code === 200) {
      editDialog.value = false;
      searchTableData(currentTypeCode.value, currentJoinCode.value);
      ElMessage({
        type: 'success',
        message: $t('others.operationSuccess')
      });
    }
  });
};

// 删除字典
const handleDelete = (row: DictionaryItem, index: number) => {
  ElMessageBox.confirm($t('others.confirmDeleteRow'), $t('others.warning'), {
    confirmButtonText: $t('others.ok'),
    cancelButtonText: $t('others.cancel'),
    type: 'warning'
  })
    .then(async () => {
      const res = await delCustDistItem({
        itemId: row.id
      });
      if (res.code === 200) {
        searchTableData(currentTypeCode.value, currentJoinCode.value);
        ElMessage({
          type: 'success',
          message: $t('others.deletionCompletion')
        });
      }
    })
    .catch(() => {
      ElMessage({
        type: 'info',
        message: $t('others.operationCancel')
      });
    });
};
</script>
<script lang="ts">
export default {
  name: 'DictionaryValueList'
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
    <el-tabs
      v-model="activeTab"
      tab-position="left"
      :style="{ height: `${tableRoot ? tableRoot.clientHeight : 600}px` }"
      @tab-change="handelTabChange"
    >
      <el-tab-pane
        v-for="(e, i) in dictionaryTypeList"
        :key="i"
        :label="e.name"
        :name="e.code"
      ></el-tab-pane>
    </el-tabs>
    <sv-table-box>
      <template #btnsBox>
        <div>
          <el-input
            v-model="keyWord"
            placeholder=""
            prefix-icon="Search"
            style="width: 320px"
            size="small"
            @keydown.enter="searchTableData(currentTypeCode, currentJoinCode)"
          >
            <template #suffix>
              <transition name="upDown" mode="out-in" appear>
                <el-icon
                  v-if="keyWord"
                  class="el-input__icon cur-pointer"
                  @click="keyWord = ''"
                  ><CircleClose
                /></el-icon>
                <el-icon v-else class="el-input__icon"><EditPen /></el-icon>
              </transition>
            </template>
          </el-input>
          <el-button
            v-btnAuth="['DictionaryData', 'Create']"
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
          <Refresh
            class="svg-18"
            @click="searchTableData(currentTypeCode, currentJoinCode)"
          />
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
          <el-table-column
            label="操作"
            min-width="200"
            width="auto"
            align="center"
          >
            <template #default="{ row, $index }">
              <el-button
                v-btnAuth="['DictionaryData', 'Edit']"
                type="warning"
                size="small"
                icon="Edit"
                @click="handleEdit(row, $index)"
              >
              </el-button>
              <el-button
                v-btnAuth="['DictionaryData', 'Delete']"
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
        label-width="100px"
        label-position="left"
      >
        <el-form-item label="字典名">
          <el-input v-model="dictionaryName" readonly placeholder=" " />
        </el-form-item>
        <el-form-item label="排序号">
          <el-input v-model="editRow.sortNo" placeholder=" " type="number" />
        </el-form-item>
        <el-form-item label="名称">
          <el-input v-model="editRow.typeName" placeholder=" " />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="editRow.status">
            <el-radio :label="1">启用</el-radio>
            <el-radio :label="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="关联上级">
          <el-select v-model="editRow.joinCode" multiple style="width: 100%">
            <el-option
              v-for="(e, i) in custDistList"
              :key="i"
              :label="e.typeName"
              :value="e.dictCode"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="editRow.remark"
            autosize
            placeholder=" "
            type="textarea"
          />
        </el-form-item>
      </el-form>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.list-root {
  @include box-size(100%, 100%);
  @include flex(row, flex-start, flex-start);
  flex: 1;
  position: relative;
  background-color: #ffffff;

  &::v-deep {
    .table-box {
      margin-top: 0 !important;
    }

    .el-tabs--left .el-tabs__header.is-left {
      margin-right: 15px !important;
    }

    .el-tabs--left .el-tabs__nav-wrap.is-left::after {
      height: unset !important;
      width: unset !important;
    }
  }
}
</style>
