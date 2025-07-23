<!-- 系统设置- 品牌列表 -->
<script lang="ts" setup>
import {
  getAllCategory,
  getBrandInfoList,
  getCategoryListByCode,
  saveBrandInfo,
  delBrandInfo,
  loadBrandDataInfo
} from '@/apis/user';
import SvTableBox from '@comps/PublicGlobal/SvTableBox.vue';
import { ElMessageBox, ElMessage } from 'element-plus';
import { useI18n } from 'vue-i18n';
import DialogBrandStoreList from '@/views/SystemManagement/components/DialogBrandStoreList.vue';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import { storage } from '@/utils';
import type { UploadProps } from 'element-plus';

const { t: $t } = useI18n();
const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL?.split('.cn/') as string[];
const fileUrl = `${baseURLArr[0]}.cn/`;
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
    const res = await getBrandInfoList({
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
      label: '品牌编码',
      fixed: false,
      minWidth: '',
      width: '150',
      prop: 'brandCode'
    },
    {
      id: 2,
      label: '品牌名称',
      fixed: false,
      minWidth: '',
      width: '200px',
      prop: 'cnName'
    },
    {
      id: 3,
      label: '英文名称',
      fixed: false,
      minWidth: '',
      width: '200px',
      prop: 'enName'
    },
    {
      id: 4,
      label: '图标',
      fixed: false,
      minWidth: '',
      width: '120px',
      prop: 'storeIcon'
    },
    {
      id: 5,
      label: '行业',
      fixed: false,
      minWidth: '',
      width: '180px',
      prop: 'industryName'
    },
    {
      id: 6,
      label: '类别',
      fixed: false,
      minWidth: '',
      width: '180px',
      prop: 'categoryName'
    },
    {
      id: 7,
      label: '创建人',
      fixed: false,
      minWidth: '',
      width: '140px',
      prop: 'creator'
    },
    {
      id: 8,
      label: '门店数',
      fixed: false,
      minWidth: '',
      width: '140px',
      prop: 'count'
    }
  ]
});
const stripe = ref(false);

// 更新品牌门店列表
const handleUpdate = (row: Dictionary) => {
  ElMessageBox.confirm(
    $t('others.confirmUpdateBrandStoreList'),
    $t('others.warning'),
    {
      confirmButtonText: $t('others.ok'),
      cancelButtonText: $t('others.cancel'),
      type: 'warning'
    }
  )
    .then(async () => {
      row.isUpdate = true;
      loadBrandDataInfo({
        brandCode: row.brandCode
      })
        .then(res => {
          if (res.code === 200) {
            searchTableData();
            ElMessage({
              type: 'success',
              message: $t('others.operationSuccess')
            });
          }
        })
        .finally(() => {
          row.isUpdate = false;
        });
      // 更新品牌门店信息
    })
    .catch(e => {
      ElMessage({
        type: 'info',
        message: $t('others.operationCancel')
      });
    });
};

// 查看门店品牌
const storeDialog = ref(false);
const rowBrandCode = ref('');
const handleCheckBrandStore = (row: any) => {
  rowBrandCode.value = row.brandCode;
  storeDialog.value = true;
};

// 新增、编辑品牌信息
const busCodeList = ref<DictionaryItem[]>([]);
const busTypeList = ref<DictionaryItem[]>([]);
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
    brandCode: '',
    cnName: '',
    enName: '',
    storeIcon: '',
    industryCode: '',
    categoryCode: '',
    creator: storage.getLocal('userInfo').value.userName,
    dataCode: ''
  };
  isEdit.value = false;
  editDialog.value = true;
};

// 图层图标上传前约束
const beforeAvatarUpload: UploadProps['beforeUpload'] = rawFile => {
  if (rawFile.size / 1024 / 1024 > 2) {
    ElMessage.error('图标大小不得超过2MB！');
    return false;
  }
  return true;
};

// 图标上传成功后处理
const handleAvatarSuccess: UploadProps['onSuccess'] = (res, uploadFile) => {
  if (res.code === 200) {
    editRow.value.storeIcon = res.data;
  }
};

const handleConfirmEdit = () => {
  saveBrandInfo(editRow.value).then(res => {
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

// 删除品牌信息
const handleDelete = (row: Dictionary) => {
  ElMessageBox.confirm('是否删除品牌信息？', $t('others.warning'), {
    confirmButtonText: $t('others.ok'),
    cancelButtonText: $t('others.cancel'),
    type: 'warning'
  }).then(async () => {
    const res = await delBrandInfo({
      brandCode: row.brandCode
    });
    if (res.code === 200) {
      searchTableData();
      ElMessage({
        type: 'success',
        message: $t('others.operationSuccess')
      });
    }
  });
};

onBeforeMount(() => {
  // 数据查询
  searchTableData();
  getCategoryListByCode().then(res => {
    if (res.code === 200) {
      busCodeList.value = res.data;
    }
  });
  getAllCategory().then(res => {
    if (res.code === 200) {
      busTypeList.value = res.data.two;
    }
  });
});
</script>
<script lang="ts">
export default {
  name: 'BrandList'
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
          <el-button class="mg-l-10 mg-b-2" size="small" @click="handleAdd">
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
          size="small"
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
              <el-image
                v-if="item.id === 4"
                :src="fileUrl + scope.row.storeIcon"
                style="width: 35px"
              />
              <span
                v-else-if="item.id === 8"
                class="cur-pointer"
                style="color: #008fbe"
                @click="handleCheckBrandStore(scope.row)"
              >
                <!-- 旋转动画 -->
                <el-icon v-show="scope.row.isUpdate">
                  <Loading class="rotate-icon" />
                </el-icon>
                {{ scope.row.count || 0 }}
              </span>
              <span
                v-else-if="item.id === 2"
                class="cur-pointer"
                style="color: #008fbe"
                @click="handleEdit(scope.row)"
              >
                {{ scope.row.cnName }}
              </span>
              <span v-else>
                {{ scope.row[item.prop] }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="auto" align="center">
            <template #default="{ row, $index }">
              <el-button
                type="warning"
                size="small"
                icon="Refresh"
                @click="handleUpdate(row, $index)"
              >
              </el-button>
              <el-button
                type="danger"
                size="small"
                icon="Delete"
                @click="handleDelete(row)"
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
    <DialogBrandStoreList
      v-model:visible="storeDialog"
      :brand-code="rowBrandCode"
    />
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
          <span>{{ isEdit ? '编辑品牌' : '新增品牌' }}</span>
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
        <el-form-item label="品牌编码">
          <el-input
            v-model="editRow.brandCode"
            :disabled="editRow.id > 0"
            placeholder=" "
          />
        </el-form-item>
        <el-form-item label="中文名称">
          <el-input v-model="editRow.cnName" placeholder=" " />
        </el-form-item>
        <el-form-item label="英文名称">
          <el-input v-model="editRow.enName" placeholder=" " />
        </el-form-item>
        <el-form-item label="图标：">
          <el-upload
            class="icon-uploader"
            :action="`${baseURL}/SitesVision-system/layer/uploadIcon`"
            :show-file-list="false"
            :on-success="handleAvatarSuccess"
            :before-upload="beforeAvatarUpload"
          >
            <el-image
              v-if="editRow.storeIcon"
              :src="fileUrl + editRow.storeIcon"
              class="avatar"
              @click.stop
            />
            <el-icon
              v-if="editRow.storeIcon"
              class="delete-icon"
              @click.stop="editRow.storeIcon = ''"
              ><Delete
            /></el-icon>
            <el-icon v-else class="uploader-icon"><Plus /></el-icon>
          </el-upload>
        </el-form-item>
        <el-form-item label="行业">
          <el-select
            v-model="editRow.industryCode"
            clearable
            filterable
            style="width: 100%"
            @change="editRow.categoryCode = ''"
          >
            <el-option
              v-for="(e, i) in busCodeList"
              :key="i"
              :label="e.name"
              :value="e.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="类别">
          <el-select
            v-model="editRow.categoryCode"
            clearable
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="(e, i) in busTypeList"
              v-show="editRow.industryCode === e.parentCode"
              :key="i"
              :label="e.name"
              :value="e.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="数据编码">
          <el-input
            v-model="editRow.dataCode"
            :disabled="editRow.id > 0"
            placeholder=" "
          />
        </el-form-item>
        <el-form-item label="创建人">
          <el-input v-model="editRow.creator" disabled placeholder=" " />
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

.rotate-icon {
  animation: rotate 2s linear infinite;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

// 上传图标
.icon-uploader {
  &::v-deep {
    .el-upload {
      width: 100px;
      height: 100px;
      border: 1px dashed #efefef;
      border-radius: 6px;
      cursor: pointer;
      position: relative;
      overflow: hidden;
      transition: var(--el-transition-duration-fast);
    }

    .el-upload:hover {
      border-color: var(--el-color-primary);
    }

    .el-icon.uploader-icon {
      font-size: 28px;
      color: #8c939d;
      text-align: center;
    }

    .el-icon.delete-icon {
      font-size: 16px;
      color: #ff1919;
      position: absolute;
      top: 2px;
      right: 2px;
      cursor: pointer;
    }
  }
}
</style>
