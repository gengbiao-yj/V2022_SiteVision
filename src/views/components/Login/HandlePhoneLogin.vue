<script setup lang="ts">
import { login } from '@/apis/user';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { basicStore } from '@/pinia';

const router = useRouter();
const { setUserInfo } = basicStore;
const emit = defineEmits(['signIn']);

// 短信表单
const noteFormRef = ref<FormInstance>();
const tipsMsg = ref<string>('获取验证码');
const limitTime = 60;
const captchaDisabled = ref<boolean>(false);
const noteFormRules = reactive<FormRules>({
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
  noteCode: [{ required: true, message: '请输入验证码！', trigger: 'blur' }]
});
const noteForm = reactive<{ phone: string; noteCode: string }>({
  phone: '', // 账户
  noteCode: '' // 密码
});

// 获取短信验证码
const handleGetCaptcha = () => {
  noteFormRef.value!.validateField('phone', val => {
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
  noteFormRef.value!.validate((res, fields) => {
    if (res) {
      const { phone, noteCode } = noteForm;
      apiUserLogin(phone.trim(), noteCode.trim());
    }
  });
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

// 自动登录
const isAutoLogin = ref<boolean>(false);
</script>
<script lang="ts">
export default {
  name: 'HandlePhoneLogin'
};
</script>

<template>
  <div>
    <el-form
      ref="noteFormRef"
      label-position="left"
      label-width="0px"
      :model="noteForm"
      :rules="noteFormRules"
    >
      <el-form-item label=" " prop="phone">
        <el-input
          v-model.number="noteForm.phone"
          placeholder="手机号"
          prefix-icon="Iphone"
          size="large"
          clearable
          type="text"
        />
      </el-form-item>
      <el-form-item label=" " prop="noteCode">
        <el-input
          v-model="noteForm.noteCode"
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
      <span
        ><el-checkbox v-model="isAutoLogin" label="自动登录" size="small"
      /></span>
      <span style="color: #009dff; cursor: pointer" @click="emit('signIn')"
        >注册账户</span
      >
    </div>
    <!-- 登录按钮 -->
    <el-button
      size="large"
      type="primary"
      style="width: 100%; margin: 15px auto; color: white"
      color="#4695ff"
      @click="loginBtnClick"
      >登录</el-button
    >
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
</style>
