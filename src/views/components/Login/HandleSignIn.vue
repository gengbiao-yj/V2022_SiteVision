<script setup lang="ts">
import { login, dataTypeByTypeID } from '@/apis/user';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { basicStore } from '@/pinia';

const router = useRouter();
const { setUserInfo } = basicStore;
const emit = defineEmits(['signIn']);

// 短信表单
const signInFormRef = ref<FormInstance>();
const tipsMsg = ref<string>('获取验证码');
const limitTime = 60;
const captchaDisabled = ref<boolean>(false);
const signInFormRules = reactive<FormRules>({
  account: [{ required: true, message: '请输入账户！', trigger: 'blur' }],
  passWord: [
    {
      required: true,
      trigger: 'blur',
      validator: (rule, value, callback) => {
        // 校验密码6-16位，包含数字和字母
        const isPassword = password => {
          const reg = /^(?=.*[0-9])(?=.*[a-zA-Z]).{6,16}$/;
          return reg.test(password);
        };
        if (!value) {
          callback(new Error('请输入密码'));
        } else if (!isPassword(value)) {
          callback(new Error('请输入符合规则的密码'));
        } else {
          callback();
        }
      }
    }
  ],
  confirmPassWord: [
    {
      required: true,
      trigger: 'blur',
      validator: (rule, value, callback) => {
        if (!value) {
          callback(new Error('请确认密码'));
        } else if (value !== signInForm.passWord) {
          callback(new Error('确认密码与注册密码不一致'));
        } else {
          callback();
        }
      }
    }
  ],
  phone: [
    {
      required: true,
      trigger: 'blur',
      validator: (rule, value, callback) => {
        // 校验手机号
        const isPhone = phone => {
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
  ],
  noteCode: [{ required: true, message: '请输入验证码！', trigger: 'blur' }],
  profession: [{ required: true, message: '请选择行业', trigger: 'change' }]
});
const professionOptions = ref<DictionaryItem[]>([]);
const signInForm = reactive({
  account: '', // 账号
  passWord: '', // 密码
  confirmPassWord: '', // 确认密码
  profession: '', // 行业
  phone: '', // 手机号
  noteCode: '' // 验证码
});

// 获取短信验证码
const handleGetCaptcha = () => {
  signInFormRef.value!.validateField('phone', val => {
    // val: boolean
    if (val) {
      if (!captchaDisabled.value) {
        captchaDisabled.value = true;
        let _limit = limitTime;
        const ti = setInterval(() => {
          if (_limit > 0) {
            _limit--;
            tipsMsg.value = `${_limit}s后重试`;
          } else {
            tipsMsg.value = '获取验证码';
            captchaDisabled.value = false;
            clearInterval(ti);
          }
        }, 1000);
      }
    }
  });
};

// 登录按钮
const loginBtnClick = () => {
  signInFormRef.value!.validate((res, fields) => {
    if (res) {
      const { phone, noteCode } = signInForm;
      apiUserLogin(phone.trim(), noteCode.trim());
    }
  });
};

const handleGetProfession = async () => {
  const { data, code, message } = await dataTypeByTypeID({
    typeID: 99
  });
  if (code === 200) {
    professionOptions.value = data;
  } else {
    ElMessage.error(message);
  }
};

/**
 * 登录接口
 * @param count         账号
 * @param password      密码
 * @param user          对接系统用户
 * @param positionID    对接系统部门ID
 */
const apiUserLogin = async (
  count: string,
  password: string,
  user = 'Admin',
  positionID = 1
) => {
  try {
    const { data, code, message } = await login({
      loginName: count,
      pwd: password,
      browser: navigator.userAgent,
      userName: user,
      positionID: positionID
    });
    if (code === 200 && !!data) {
      setUserInfo(data);
      ElMessage.success('登录成功,即将进入系统！');
      const ti = setTimeout(() => {
        ElMessage.closeAll();
        router.replace('/Main');
        clearTimeout(ti);
      }, 800);
    } else {
      ElMessage.error(message);
    }
  } catch (error) {
    console.log(error);
  }
};

onMounted(() => {
  handleGetProfession();
});
</script>
<script lang="ts">
export default {
  name: 'HandleSignIn'
};
</script>

<template>
  <div>
    <el-form
      ref="signInFormRef"
      label-position="left"
      label-width="0px"
      :model="signInForm"
      :rules="signInFormRules"
    >
      <el-form-item label=" " prop="account">
        <el-input
          v-model="signInForm.account"
          placeholder="账号"
          prefix-icon="User"
          size="large"
          clearable
        />
      </el-form-item>
      <el-form-item label=" " prop="passWord">
        <el-input
          v-model="signInForm.passWord"
          placeholder="密码：6-16位包含数字和字母"
          prefix-icon="Lock"
          size="large"
          type="password"
          show-password
          clearable
        />
      </el-form-item>
      <el-form-item label=" " prop="confirmPassWord">
        <el-input
          v-model="signInForm.confirmPassWord"
          placeholder="确认密码"
          prefix-icon="Lock"
          size="large"
          type="password"
          show-password
          clearable
        />
      </el-form-item>
      <el-form-item label=" " prop="profession">
        <el-select
          v-model="signInForm.profession"
          placeholder="行业"
          prefix-icon="User"
          style="width: 100%"
        >
          <el-option
            v-for="item in professionOptions"
            :key="item.dict_Code"
            :label="item.type_Name"
            :value="item.dict_Code"
          >
          </el-option>
        </el-select>
        <el-tooltip effect="light" placement="right-start">
          <template #content>
            <div style="width: 70px">
              注意：注册后，行业不可再修改。登录后，在个人中心设置自己品牌和关注品牌。
            </div>
          </template>
          <el-icon class="warning-icon"><Warning /></el-icon>
        </el-tooltip>
      </el-form-item>
      <el-form-item label=" " prop="phone">
        <el-input
          v-model.number="signInForm.phone"
          placeholder="手机号"
          prefix-icon="Iphone"
          size="large"
          clearable
          type="text"
        />
      </el-form-item>
      <el-form-item label=" " prop="noteCode">
        <el-input
          v-model="signInForm.noteCode"
          placeholder="验证码"
          prefix-icon="Message"
          size="large"
          clearable
          style="width: calc(100% - 120px)"
        >
        </el-input>
        <el-button
          :disabled="captchaDisabled"
          plain
          style="width: 110px; margin-left: 10px"
          size="large"
          @click="handleGetCaptcha"
          >{{ tipsMsg }}
        </el-button>
      </el-form-item>
    </el-form>
    <div class="alert-msg">
      <el-button
        size="large"
        type="primary"
        style="width: 70%; color: white"
        color="#4695ff"
        @click="loginBtnClick"
        >注册</el-button
      >
      <span style="color: #009dff; cursor: pointer" @click="emit('signIn')"
        >使用已有账号登录</span
      >
    </div>
  </div>
</template>

<style scoped lang="scss">
.alert-msg {
  @include flex(row, space-between, center);
  width: 100%;
  text-align: center;
  font: {
    size: 12px;
    weight: 400;
    family: PingFangSC-Regular, PingFang SC;
  }
  color: #999;
}

.warning-icon {
  color: #e6a23c;
  position: absolute;
  top: 10px;
  right: -24px;
  font-size: 18px;
  cursor: pointer;
}
</style>
