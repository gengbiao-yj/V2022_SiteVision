<!-- 客户设置- 对外接口请求列表，用于将地图数据向外部系统抛出 -->
<script lang="ts" setup>
import {
  getCusApiList,
  delCusApi,
  saveCusApiInfo,
  dataTypeByTypeID,
  getLayersList
} from '@/apis/user';
import { basicStore } from '@/pinia';
import SvTableBox from '@comps/PublicGlobal/SvTableBox.vue';
import { ElMessageBox, ElMessage } from 'element-plus';
import { useI18n } from 'vue-i18n';

const { t: $t } = useI18n();
const userInfo = basicStore.getUserInfo();
/*  数据列表
------------------------------------------------ */
const filterForm = reactive({
  keyWord: '' // 模糊查询
});
const currentPage = ref(1); // 当前页码
const pageSize = ref(15); // 每页数据量
const total = ref(0);
const loading = ref(false); // 加载动画
const tableData = reactive<Array<any>>([]); // 表格数据
const btnList = ref<DictionaryItem[]>([]);
const layerList = ref<any[]>([]); // 图层列表（非内置点、面图层）

// 查询列表数据
const searchTableData = async () => {
  try {
    loading.value = true;
    const res = await getCusApiList({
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

/*  列表功能
------------------------------------------------ */
const tableRoot = ref(); // 表格容器实例，用于全屏

// 表格列配置
const checkedTableColumn = reactive({
  value: [
    {
      id: 1,
      label: '配置名称',
      fixed: false,
      minWidth: '',
      width: '260',
      prop: 'name'
    },
    {
      id: 2,
      label: '数据同步地址',
      fixed: false,
      minWidth: '',
      width: '260',
      prop: 'url'
    },
    {
      id: 3,
      label: '业务接口地址',
      fixed: false,
      minWidth: '',
      width: '260',
      prop: 'callBackUrl'
    },
    {
      id: 4,
      label: '图层名称',
      fixed: false,
      minWidth: '',
      width: '160',
      prop: 'layerName'
    },
    {
      id: 5,
      label: '执行按钮',
      fixed: false,
      minWidth: '',
      width: '140',
      prop: 'actionName'
    },
    {
      id: 6,
      label: '备注',
      fixed: false,
      minWidth: '',
      width: '260',
      prop: 'remark'
    },
    {
      id: 7,
      label: '创建人',
      fixed: false,
      minWidth: '',
      width: '160',
      prop: 'creator'
    },
    {
      id: 8,
      label: '创建时间',
      fixed: false,
      minWidth: '',
      width: '160',
      prop: 'createDate'
    }
  ]
});
const stripe = ref(false);

// 编辑字典
const editRow = ref<any>({});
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
    name: '',
    url: '',
    method: '',
    layerId: '',
    action: '',
    actionName: '',
    remark: '',
    cusNo: userInfo.cusNo || '',
    createDate: '',
    creator: userInfo.userName
  };
  isEdit.value = false;
  editDialog.value = true;
};

const handleConfirmEdit = () => {
  saveCusApiInfo(editRow.value).then(res => {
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

// 删除
const handleDelete = (row: Dictionary) => {
  ElMessageBox.confirm($t('others.confirmDeleteRow'), $t('others.warning'), {
    confirmButtonText: $t('others.ok'),
    cancelButtonText: $t('others.cancel'),
    type: 'warning'
  })
    .then(async () => {
      const res = await delCusApi({
        apiId: row.id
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

// 数据查询
searchTableData();
dataTypeByTypeID({
  typeID: 465
}).then(res => {
  const { code, data } = res;
  if (code === 200) {
    btnList.value = data;
  }
});
getLayersList({
  layerType: '',
  cusNo: userInfo.cusNo
}).then(res => {
  const { code, data } = res;
  if (code === 200) {
    layerList.value = [];
    data.map((group: any) => {
      group.layerList.forEach((layer: any) => {
        if (
          (layer.layerType === 30 || layer.layerType === 10) &&
          layer.isSystemLayer === 0
        ) {
          layerList.value.push({
            id: layer.id,
            name: `【${group.groupName}】- ${layer.layerName}`
          });
        }
      });
    });
  }
});
</script>
<script lang="ts">
export default {
  name: 'ExternallyHttpRequest'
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
          <el-table-column
            label="操作"
            fixed="right"
            width="200"
            align="center"
          >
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
          <span>{{ isEdit ? '编辑对外接口' : '新增对外接口' }}</span>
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
        <el-form-item label="配置名称">
          <el-input v-model="editRow.name" placeholder=" " />
        </el-form-item>
        <el-form-item label="数据同步地址">
          <el-input v-model="editRow.url" placeholder=" " type="textarea" />
        </el-form-item>
        <!--        <el-form-item label="接口方法">-->
        <!--          <el-radio-group v-model="editRow.method">-->
        <!--            <el-radio label="post" />-->
        <!--            <el-radio label="get" />-->
        <!--          </el-radio-group>-->
        <!--        </el-form-item>-->
        <el-form-item label="业务接口地址">
          <el-input
            v-model="editRow.callBackUrl"
            placeholder=" "
            type="textarea"
          />
        </el-form-item>
        <!--        <el-form-item label="业务接口方法">-->
        <!--          <el-radio-group v-model="editRow.callBackMethod">-->
        <!--            <el-radio label="post" />-->
        <!--            <el-radio label="get" />-->
        <!--          </el-radio-group>-->
        <!--        </el-form-item>-->
        <el-form-item label="图层">
          <el-select v-model="editRow.layerId" style="width: 100%">
            <el-option
              v-for="item in layerList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="执行按钮">
          <el-select v-model="editRow.action" style="width: 100%">
            <el-option
              v-for="item in btnList"
              :key="item.dictCode"
              :label="item.typeName"
              :value="item.dictCode"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="editRow.remark" placeholder=" " type="textarea" />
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
