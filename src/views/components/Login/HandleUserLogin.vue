<script setup lang="ts">
import { login } from '@/apis/user';
import MD5 from 'js-md5';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { basicStore } from '@/pinia';
import { storage } from '@/utils';
import { isIframe } from '@/utils';
import { busOn, busEmit } from '@/utils/hooks';

// 接收来自 sw-render 的通信传参
const postMessage = (event: any) => {
  try {
    event.data.api && busEmit(event.data.api, event.data);
  } catch (error) {
    console.log('postMessage error', error);
  }
};
window.addEventListener('message', postMessage, false);
onBeforeUnmount(() => {
  window.removeEventListener('message', postMessage);
});

const _isIframe = ref<boolean>(isIframe());
onMounted(() => {
  if (_isIframe.value) {
    // 向 sw-render 请求用户登录信息
    const type = 'getSwUserInfo';
    window.parent.postMessage(
      {
        type,
        page: 'swSitesVision'
      },
      '*'
    );
    busOn(type, (res: any) => {
      accountForm.account = res.data.loginName;
      accountForm.passWord = res.data.pwd;
      loginBtnClick();
    });
  }
});

const router = useRouter();
const { setUserInfo, setAutoLoginConfig } = basicStore;
const emit = defineEmits(['signIn']);

// 账号表单
const accountFormRef = ref<FormInstance>();
const accountFormRules = reactive<FormRules>({
  account: [{ required: true, message: '请输入账户！', trigger: 'blur' }],
  passWord: [{ required: true, message: '请输入密码！', trigger: 'blur' }]
});
const accountForm = reactive<{ account: string; passWord: string }>({
  account: '', // 账户
  passWord: '' // 密码
});

// 登录按钮
const loginBtnClick = () => {
  accountFormRef.value!.validate((res, fields) => {
    if (res) {
      const { account, passWord } = accountForm;
      apiUserLogin(account.trim(), MD5(passWord.trim()));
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
      storage.setSession('isLogin', true);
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
  name: 'HandleUserLogin'
};
</script>

<template>
  <div>
    <el-form
      ref="accountFormRef"
      label-position="left"
      label-width="0px"
      :model="accountForm"
      :rules="accountFormRules"
    >
      <el-form-item label=" " prop="account">
        <el-input
          v-model="accountForm.account"
          placeholder="账号"
          prefix-icon="User"
          size="large"
          clearable
        />
      </el-form-item>
      <el-form-item label=" " prop="passWord">
        <el-input
          v-model="accountForm.passWord"
          placeholder="密码"
          prefix-icon="Lock"
          size="large"
          type="password"
          show-password
          clearable
        />
      </el-form-item>
    </el-form>
    <div class="alert-msg">
      <span
        ><el-checkbox
          v-model="isAutoLogin"
          label="自动登录"
          size="small"
          @change="setAutoLoginConfig"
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
