<!-- 系统设置- 客户管理 -->
<script lang="ts" setup>
import {
  getCustomerList,
  getBrandList,
  dataTypeByTypeID,
  saveCustomerInfo,
  settingCustomerDuration,
  disableOrEnableCustomer,
  getCategoryListByCode
} from '@/apis/user';
import SvTableBox from '@comps/PublicGlobal/SvTableBox.vue';
import { ElMessage, type FormRules } from 'element-plus';
import { useI18n } from 'vue-i18n';
import type { Ref } from 'vue';
import MD5 from 'js-md5';
import type { FormInstance } from 'element-plus';

const editFormRef = ref<FormInstance>();
const rules = reactive<FormRules>({
  pwd: [
    {
      required: true,
      trigger: 'blur',
      validator: (rule, value, callback) => {
        // 校验密码6-16位，包含数字和字母
        const isPassword = (password: any) => {
          const reg = /^(?=.*[0-9])(?=.*[a-zA-Z]).{6,16}$/;
          return reg.test(password);
        };
        if (!value) {
          callback(new Error('请输入密码'));
        } else if (!isPassword(value)) {
          callback(new Error('请输入符合规则的密码：6-16位包含数字和字母'));
        } else {
          callback();
        }
      }
    }
  ],
  manageAccount: [{ required: true, message: '请填选内容', trigger: 'blur' }],
  becomeDueDate: [{ required: true, message: '请填选内容', trigger: 'blur' }],
  openingDate: [{ required: true, message: '请填选内容', trigger: 'blur' }],
  status: [{ required: true, message: '请填选内容', trigger: 'blur' }],
  poiCode: [{ required: true, message: '请填选内容', trigger: 'blur' }],
  cusNo: [{ required: true, message: '请填选内容', trigger: 'blur' }],
  cusName: [{ required: true, message: '请填选内容', trigger: 'blur' }]
});
const emits = defineEmits(['checkCusAccount']);
const { t: $t } = useI18n();
const filterForm = reactive({
  keyWord: '' // 模糊查询
});
const currentPage = ref(1); // 当前页码
const pageSize = ref(15); // 每页数据量
const total = ref(0);
const loading = ref(false); // 加载动画
const tableData = reactive<Array<Dictionary>>([]); // 表格数据
const brandList = ref<Array<Dictionary>>([]); // 品牌下拉项

// 查询列表数据
const searchTableData = async () => {
  try {
    loading.value = true;
    const res = await getCustomerList({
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

const tableRoot = ref(); // 表格容器实例，用于全屏
// 表格列配置
const checkedTableColumn = reactive({
  value: [
    {
      id: 1,
      label: '客户名称',
      fixed: 'left',
      minWidth: '',
      width: '240',
      prop: 'cusName'
    },
    {
      id: 2,
      label: '客户编码',
      fixed: 'left',
      minWidth: '',
      width: '220',
      prop: 'cusNo'
    },
    {
      id: 3,
      label: '所属行业',
      fixed: false,
      minWidth: '',
      width: '140',
      prop: 'busCodeName'
    },
    {
      id: 4,
      label: '类型',
      fixed: false,
      minWidth: '',
      width: '120',
      prop: 'cusTypeName'
    },
    {
      id: 5,
      label: '状态',
      fixed: false,
      minWidth: '',
      width: '120',
      prop: 'statusName'
    },
    // {
    //   id: 6,
    //   label: '关注POI',
    //   fixed: false,
    //   minWidth: '',
    //   width: '160',
    //   prop: 'poiName'
    // },
    {
      id: 7,
      label: '开通时间',
      fixed: false,
      minWidth: '',
      width: '150',
      prop: 'openingDate'
    },
    {
      id: 8,
      label: '到期时间',
      fixed: false,
      minWidth: '',
      width: '150',
      prop: 'becomeDueDate'
    },
    {
      id: 9,
      label: '转正时间',
      fixed: false,
      minWidth: '',
      width: '150',
      prop: 'confirmationDate'
    },
    {
      id: 10,
      label: '用户数',
      fixed: false,
      minWidth: '',
      width: '120',
      prop: 'count'
    },
    {
      id: 11,
      label: '备注',
      fixed: false,
      minWidth: '',
      width: '250',
      prop: 'remark'
    }
  ]
});
const stripe = ref(false);

// 编辑
const busCodeList = ref<DictionaryItem[]>([]);
const statusList = ref<DictionaryItem[]>([]);
const editRow = ref({}) as Ref<any>;
const isEdit = ref(false);
const editDialog = ref(false);
const handleEdit = (row: any) => {
  editFormRef.value?.resetFields();
  editRow.value = JSON.parse(JSON.stringify(row));
  editRow.value.cusBrand = editRow.value.cusBrandList
    ? editRow.value.cusBrandList.split(',')
    : [];
  isEdit.value = true;
  editDialog.value = true;
  handleGetBrandList();
};
const endData = ref('');
const optionDialog = ref(false);
const optionLabel = ref('');
const optionCusNo = ref('');
const optionType = ref(0);
// 新增客户
const handleAdd = () => {
  editFormRef.value?.resetFields();
  editRow.value = {
    id: 0,
    cusName: '', // 客户名称
    cusNo: '', //  客户编号
    busCode: '', //  行业 数据字典 99
    cusBrandList: '', //  关注竞品 品牌编码逗号隔开
    cusBrand: [], // 关注竞品,实际绑定值
    poiCode: '', //  关注poi
    status: '', //  状态 数据字典 446
    becomeDueDate: '', //  到期时间
    remark: '', // 备注
    manageAccount: '', //  管理账号
    pwd: '', //  管理密码
    openingDate: '', //  开通时间
    confirmationDate: '' //  转正时间
  };
  isEdit.value = false;
  editDialog.value = true;
};

// 保存客户信息
const handleConfirmEdit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return;
  await formEl.validate((valid, fields) => {
    if (valid) {
      editRow.value.cusBrandList = editRow.value.cusBrand.join(',');
      const _data = { ...editRow.value };
      !!_data.pwd && (_data.pwd = MD5(_data.pwd.trim()));
      saveCustomerInfo(_data).then(res => {
        if (res.code === 200) {
          editDialog.value = false;
          searchTableData();
          ElMessage({
            type: 'success',
            message: $t('others.operationSuccess')
          });
        }
      });
    }
  });
};

// 客户信息变更
const handleChange = (title: string, row: any, type: number) => {
  endData.value = row.becomeDueDate;
  optionLabel.value = title;
  optionCusNo.value = row.cusNo;
  optionType.value = type;
  optionDialog.value = true;
};

// 客户信息变更
const handleConfirmOption = () => {
  settingCustomerDuration({
    cusNo: optionCusNo.value,
    endDate: endData.value,
    type: optionType.value // 1:转正  2：续费  3:延长试用
  }).then(res => {
    if (res.code === 200) {
      optionDialog.value = false;
      searchTableData();
      ElMessage({
        type: 'success',
        message: $t('others.operationSuccess')
      });
    }
  });
};

// 客户信息禁用启用
const handleDisabled = (row: any) => {
  disableOrEnableCustomer({
    cusNo: row.cusNo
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

// 由行业获取竞品
const handleGetBrandList = () => {
  getBrandList({
    industryCode: editRow.value.busCode
  }).then(e => {
    if (e.code === 200) {
      brandList.value = e.data;
    }
  });
};

onBeforeMount(() => {
  // 数据查询
  searchTableData();
  dataTypeByTypeID({
    typeID: '446' // 行业、状态
  }).then(res => {
    if (res.code === 200) {
      statusList.value = res.data;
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
  name: 'CustomerManagement'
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
              <Plus />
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
            <template #default="{ row }">
              <span v-if="item.id !== 1">
                {{ row[item.prop] }}
              </span>
              <span
                v-if="item.id === 1"
                class="cur-pointer"
                style="color: #008fbe"
                @click="handleEdit(row)"
              >
                {{ row[item.prop] }}
              </span>
            </template>
          </el-table-column>
          <el-table-column
            label="操作"
            width="400"
            align="center"
            fixed="right"
          >
            <template #default="{ row }">
              <el-button
                type="warning"
                size="small"
                text
                :disabled="row.cusType !== '445001'"
                @click="handleChange('转正', row, 1)"
              >
                转正
              </el-button>
              <el-button
                type="warning"
                size="small"
                text
                :disabled="row.cusType !== '445002'"
                @click="handleChange('续费', row, 2)"
              >
                续费
              </el-button>
              <el-button
                :type="row.status === '446004' ? 'success' : 'danger'"
                size="small"
                text
                @click="handleDisabled(row)"
              >
                {{ row.status === '446004' ? '启用' : '禁用' }}
              </el-button>
              <el-button
                type="warning"
                size="small"
                text
                @click="
                  emits('checkCusAccount', {
                    cusNo: row.cusNo,
                    cusName: row.cusName
                  })
                "
              >
                查看账号
              </el-button>
              <el-button
                type="warning"
                size="small"
                text
                :disabled="row.cusType !== '445001'"
                @click="handleChange('延长试用', row, 3)"
              >
                延长试用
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
      width="1366px"
      :show-close="false"
    >
      <template #header>
        <div class="dialog-header">
          <span>{{ !isEdit ? '新增客户' : '编辑客户信息' }}</span>
          <el-button
            type="primary"
            size="small"
            style="margin-left: auto"
            @click="handleConfirmEdit(editFormRef)"
          >
            {{ $t(`btnSwitch.btnSave`) }}
          </el-button>
          <el-button size="small" type="danger" @click="editDialog = false">
            {{ $t(`btnSwitch.btnCancel`) }}
          </el-button>
        </div>
      </template>
      <!-- 编辑表单 -->
      <el-form
        ref="editFormRef"
        :rules="rules"
        :model="editRow"
        label-width="100px"
        label-position="right"
      >
        <el-row>
          <el-col :span="8">
            <el-form-item label="客户名称" prop="cusName">
              <el-input v-model="editRow.cusName" placeholder=" " />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="客户编码" prop="cusNo">
              <el-input
                v-model="editRow.cusNo"
                :disabled="editRow.id > 0"
                placeholder=" "
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="行业">
              <el-select
                v-model="editRow.busCode"
                :disabled="editRow.id > 0"
                style="width: 100%"
                clearable
                @change="handleGetBrandList"
              >
                <el-option
                  v-for="(e, i) in busCodeList"
                  :key="i"
                  :label="e.name"
                  :value="e.code"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="关注竞品">
              <el-select
                v-model="editRow.cusBrand"
                style="width: 100%"
                clearable
                filterable
                multiple
              >
                <el-option
                  v-for="(e, i) in brandList"
                  :key="i"
                  :label="e.cnName"
                  :value="e.brandCode"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <!--          <el-col :span="8">-->
          <!--            <el-form-item label="关注POI" prop="poiCode">-->
          <!--              <el-input v-model="editRow.poiCode" placeholder=" " />-->
          <!--            </el-form-item>-->
          <!--          </el-col>-->
          <el-col :span="8">
            <el-form-item label="状态" prop="status">
              <el-select
                v-model="editRow.status"
                :disabled="editRow.id > 0"
                style="width: 100%"
                clearable
              >
                <el-option
                  v-for="(e, i) in statusList"
                  :key="i"
                  :label="e.typeName"
                  :value="e.dictCode"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="开通时间" prop="openingDate">
              <el-date-picker
                v-model="editRow.openingDate"
                :disabled="editRow.id > 0"
                type="date"
                style="width: 100%"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="到期时间" prop="becomeDueDate">
              <el-date-picker
                v-model="editRow.becomeDueDate"
                :disabled="editRow.id > 0"
                type="date"
                style="width: 100%"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="管理账号" prop="manageAccount">
              <el-input
                v-model="editRow.manageAccount"
                :disabled="editRow.id > 0"
                placeholder=" "
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="管理密码" prop="pwd">
              <el-input
                v-model="editRow.pwd"
                placeholder="密码：6-16位包含数字和字母"
              />
            </el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="备注">
              <el-input
                v-model="editRow.remark"
                type="textarea"
                autosize
                placeholder=" "
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-dialog>
    <!-- 客户信息操作弹窗，渲染到body -->
    <el-dialog
      v-model="optionDialog"
      append-to-body
      draggable
      width="500px"
      :show-close="false"
    >
      <template #header>
        <div class="dialog-header">
          <span>{{ optionLabel }}</span>
          <el-button
            type="primary"
            size="small"
            style="margin-left: auto"
            @click="handleConfirmOption"
          >
            {{ $t(`btnSwitch.btnConfirm`) }}
          </el-button>
          <el-button size="small" type="danger" @click="optionDialog = false">
            {{ $t(`btnSwitch.btnCancel`) }}
          </el-button>
        </div>
      </template>
      <!-- 编辑表单 -->
      <el-form label-width="100px" label-position="right">
        <el-row>
          <el-col :span="24">
            <el-form-item label="到期时间">
              <el-date-picker
                v-model="endData"
                type="date"
                style="width: 100%"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
          </el-col>
        </el-row>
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
