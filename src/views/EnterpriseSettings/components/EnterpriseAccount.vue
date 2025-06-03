<!-- 企业信息- 账号管理 -->
<script lang="ts" setup>
import {
  getCustomerAccountList,
  addUser,
  resetCusPassword,
  disableOrEnableCustomerAccount
} from '@/apis/user';
import { basicStore } from '@/pinia';
import SvTableBox from '@comps/PublicGlobal/SvTableBox.vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { useI18n } from 'vue-i18n';
import MD5 from 'js-md5';
const { t: $t } = useI18n();
const userInfo = basicStore.getUserInfo();
/*  数据列表
------------------------------------------------ */
const total = ref(0);
const loading = ref(false); // 加载动画
const tableData = reactive<Array<Dictionary>>([]); // 表格数据
const editFormRef = ref<FormInstance>();
const pwdFormRef = ref<FormInstance>();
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
  newPwd: [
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
  userName: [{ required: true, message: '请填选内容', trigger: 'blur' }],
  loginName: [{ required: true, message: '请填选内容', trigger: 'blur' }],
  phone: [
    {
      required: true,
      trigger: 'blur',
      validator: (rule, value, callback) => {
        // 校验手机号
        const isPhone = (phone: any) => {
          const reg = /^1[3-9][0-9]{9}$/;
          return reg.test(phone);
        };
        if (!value) {
          callback(new Error('请输入手机号'));
        } else if (!isPhone(value)) {
          callback(new Error('请输入正确的手机号'));
        } else {
          callback();
        }
      }
    }
  ]
});

// 查询列表数据
const searchTableData = async () => {
  try {
    loading.value = true;
    const res = await getCustomerAccountList({
      cusNo: userInfo.cusNo,
      cusType: '',
      startDate: '',
      endDate: '',
      userName: '',
      pageSize: '',
      pageNum: ''
    });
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

/*  列表功能
------------------------------------------------ */
const tableRoot = ref(); // 表格容器实例，用于全屏

// 表格列配置
const checkedTableColumn = reactive({
  value: [
    {
      id: 1,
      label: '姓名',
      fixed: false,
      minWidth: '',
      width: '300',
      prop: 'userName'
    },
    {
      id: 2,
      label: '登录名',
      fixed: false,
      minWidth: '',
      width: '150',
      prop: 'loginName'
    },
    {
      id: 3,
      label: '手机号',
      fixed: false,
      minWidth: '',
      width: '150',
      prop: 'phone'
    },
    {
      id: 4,
      label: '上次登录时间',
      fixed: false,
      minWidth: '',
      width: '250',
      prop: 'lastLoginTime'
    }
  ]
});
const stripe = ref(false);

// 编辑字典
const editRow = ref<any>({});
const editPwd = ref<any>({
  userId: '',
  newPwd: ''
});
const editDialog = ref(false);
const editPwdDialog = ref(false);
const handleEdit = (row: any) => {
  pwdFormRef.value?.resetFields();
  editPwd.value.userId = row.userId;
  editPwdDialog.value = true;
};
const handleAdd = () => {
  editRow.value = {
    userId: 0,
    cusNo: userInfo.cusNo, // 客户编码
    userName: '', // 姓名
    loginName: '', // 登录名
    pwd: '', // 密码
    phone: '' // 手机号
  };
  editFormRef.value?.resetFields();
  editDialog.value = true;
};

const handleConfirmEdit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return;
  await formEl.validate((valid, fields) => {
    if (valid) {
      const _data = { ...editRow.value };
      !!_data.pwd && (_data.pwd = MD5(_data.pwd));
      addUser(_data).then(res => {
        if (res.code === 200) {
          editDialog.value = false;
          searchTableData();
          ElMessage({
            type: 'success',
            message: $t('others.operationSuccess')
          });
        } else {
          ElMessage({
            type: 'error',
            message: res.message
          });
        }
      });
    }
  });
};

const handleConfirmNewPwd = async (formEl: FormInstance | undefined) => {
  if (!formEl) return;
  await formEl.validate((valid, fields) => {
    if (valid) {
      !!editPwd.value.newPwd &&
        (editPwd.value.newPwd = MD5(editPwd.value.newPwd));
      resetCusPassword(editPwd.value).then(res => {
        if (res.code === 200) {
          editPwdDialog.value = false;
          searchTableData();
          ElMessage({
            type: 'success',
            message: $t('others.operationSuccess')
          });
        } else {
          ElMessage({
            type: 'error',
            message: res.message
          });
        }
      });
    }
  });
};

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
  searchTableData();
});
</script>
<script lang="ts">
export default {
  name: 'EnterpriseAccount'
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
          placement="top-start"
        >
          <Refresh class="svg-18" @click="searchTableData" />
        </el-tooltip>
        <!-- 斑马纹-->
        <el-tooltip
          effect="dark"
          :content="$t(`tooltip.stripe`)"
          placement="top-start"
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
          height="calc(100% - 30px)"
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
            <template #default="{ row }">
              <!-- v-btnAuth="['Dictionary', 'Edit']" -->
              <el-button
                type="warning"
                text
                size="small"
                @click="handleEdit(row)"
              >
                重置密码
              </el-button>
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
          <span>账号信息</span>
          <el-button
            size="small"
            style="margin-left: auto"
            @click="editDialog = false"
          >
            {{ $t(`others.cancel`) }}
          </el-button>
          <el-button
            type="primary"
            size="small"
            @click="handleConfirmEdit(editFormRef)"
          >
            {{ $t(`others.ok`) }}
          </el-button>
        </div>
      </template>
      <!-- 编辑表单 -->
      <el-form
        ref="editFormRef"
        :rules="rules"
        :model="editRow"
        label-width="100px"
        label-position="left"
      >
        <el-form-item label="客户编码">
          <el-input v-model="editRow.cusNo" :disabled="true" placeholder=" " />
        </el-form-item>
        <el-form-item label="姓名" prop="userName">
          <el-input
            v-model="editRow.userName"
            :disabled="editRow.userId > 0"
            placeholder=" "
          />
        </el-form-item>
        <el-form-item label="登录名" prop="loginName">
          <el-input
            v-model="editRow.loginName"
            :disabled="editRow.userId > 0"
            placeholder=" "
          />
        </el-form-item>
        <el-form-item label="密码" prop="pwd">
          <el-input
            v-model="editRow.pwd"
            :disabled="editRow.userId > 0"
            placeholder=" "
          />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="editRow.phone" placeholder=" " />
        </el-form-item>
      </el-form>
    </el-dialog>
    <!-- 重置密码，渲染到body -->
    <el-dialog
      v-model="editPwdDialog"
      append-to-body
      draggable
      width="650px"
      :show-close="false"
    >
      <template #header>
        <div class="dialog-header">
          <span>重置密码</span>
          <el-button
            size="small"
            style="margin-left: auto"
            @click="editPwdDialog = false"
          >
            {{ $t(`others.cancel`) }}
          </el-button>
          <el-button
            type="primary"
            size="small"
            @click="handleConfirmNewPwd(pwdFormRef)"
          >
            {{ $t(`others.ok`) }}
          </el-button>
        </div>
      </template>
      <!-- 编辑表单 -->
      <el-form
        ref="pwdFormRef"
        :rules="rules"
        :model="editPwd"
        label-width="100px"
        label-position="left"
      >
        <el-form-item label="新密码" prop="newPwd">
          <el-input v-model="editPwd.newPwd" placeholder=" " />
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
    .table-pagination {
      display: none;
    }
  }
}
</style>
