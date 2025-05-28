<!-- name: 个人信息 -->
<script setup lang="ts">
import { basicStore } from '@/pinia';
import { saveUser, changPwd } from '@/apis/user';
import { checkMail, checkPhone, checkNewPassword } from '@/utils';
import { ElMessage } from 'element-plus';
import type { FormInstance } from 'element-plus';
import MD5 from 'js-md5';

/**
 * 修改个人信息
 */
const personSwitch = ref(false); // 编辑动作
const personInfo = reactive<UserLogin>(basicStore.getUserInfo()); // 个人信息

// 重置个人信息
const resetInfo = () => {
  const { leader, loginName, dept, mail, phone, position, userName } =
    basicStore.getUserInfo();

  personInfo.leader = leader;
  personInfo.loginName = loginName;
  personInfo.dept = dept;
  personInfo.mail = mail;
  personInfo.phone = phone;
  personInfo.position = position;
  personInfo.userName = userName;
};

// 校验
const rulesRef = ref<FormInstance>(); // form 表单实例
const rules = reactive({
  userName: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  loginName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [{ required: true, validator: checkPhone, trigger: 'blur' }],
  mail: [{ required: true, validator: checkMail, trigger: 'blur' }]
});

// 保存信息
const saveInfo = async () => {
  if (rulesRef.value) {
    try {
      const res = await rulesRef.value.validate();
      if (res) {
        const { data, code } = await saveUser(personInfo);
        if (code === 200) {
          ElMessage.success('保存成功');
          basicStore.setUserInfo(personInfo);
          personSwitch.value = false;
        } else {
          ElMessage.error('保存失败');
        }
      }
    } catch (e) {
      ElMessage.error('保存失败');
    }
  } else {
    return;
  }
};

/**
 * 修改密码
 */
const passwordSwitch = ref(false); // 编辑动作
const passwordInfo = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
}); // 密码信息

// 重置密码信息
const resetPasswordInfo = () => {
  passwordInfo.oldPassword = '';
  passwordInfo.newPassword = '';
  passwordInfo.confirmPassword = '';
};
// 校验
const passwordRulesRef = ref<FormInstance>(); // form 表单实例
// 新密码确认
const confirmNewPassword = (
  rule: object,
  value: string,
  callback: (err?: object) => void
) => {
  if (value === '') {
    callback(new Error('请确认密码'));
  } else {
    if (value !== passwordInfo.newPassword) {
      return callback(new Error('两次输入密码不一致'));
    }
    callback();
  }
};
const passwordRules = reactive({
  oldPassword: [{ required: true, message: '请输入旧密码', trigger: 'blur' }],
  newPassword: [
    { required: true, validator: checkNewPassword, trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, validator: confirmNewPassword, trigger: 'blur' }
  ]
});

// 保存新密码
const savePasswordInfo = async () => {
  if (passwordRulesRef.value) {
    try {
      const res = await passwordRulesRef.value.validate();
      if (res) {
        const { code, messageCn } = await changPwd({
          cusNo: basicStore.userInfo.cusNo,
          loginName: basicStore.userInfo.loginName,
          newPwd: MD5(passwordInfo.newPassword.trim()),
          pwd: MD5(passwordInfo.oldPassword.trim())
        });
        if (code === 200) {
          ElMessage.success(messageCn);
          passwordSwitch.value = false;
        } else {
          ElMessage.error(messageCn);
        }
      }
    } catch (e) {
      ElMessage.error('修改失败');
    }
  } else {
    return;
  }
};

// 初始化
const init = () => {
  resetPasswordInfo();
  if (passwordRulesRef.value) {
    passwordRulesRef.value.resetFields();
  }
};
</script>
<script lang="ts">
export default {
  name: 'PersonInfo'
};
</script>

<template>
  <div>
    <div class="info-box">
      <div class="title mg-b-15">
        <div class="left">
          <UserFilled class="svg-14 mg-r-5" />
          <span class="ft-s-13 ft-w-6">个人信息</span>
        </div>
        <div class="right">
          <el-switch
            v-model="personSwitch"
            size="small"
            inline-prompt
            width="45px"
            active-text="编辑"
            inactive-text="编辑"
            inactive-color="#999"
          />
        </div>
      </div>
      <div class="content">
        <!--      <sv-replace-img-->
        <!--        :edit="personSwitch"-->
        <!--        :src="personInfo.avatar"-->
        <!--        :size="70"-->
        <!--        shape="square"-->
        <!--        class="mg-b-10 mg-l-20"-->
        <!--        @success="e => (personInfo.avatar = e)"-->
        <!--      >-->
        <!--      </sv-replace-img>-->
        <el-form
          ref="rulesRef"
          label-position="left"
          label-width="90px"
          :model="personInfo"
          :rules="rules"
          status-icon
        >
          <el-form-item label="用户名：" prop="userName">
            <transition name="inOut" mode="out-in" appear>
              <div v-if="!personSwitch" class="tx-align-r w-100">
                {{ personInfo.userName }}
              </div>
              <el-input v-else v-model="personInfo.userName" clearable />
            </transition>
          </el-form-item>
          <!--        <el-form-item label="姓名：" prop="loginName">-->
          <!--          <transition name="inOut" mode="out-in" appear>-->
          <!--            <div v-if="!personSwitch" class="tx-align-r w-100">{{-->
          <!--              personInfo.loginName-->
          <!--            }}</div>-->
          <!--            <el-input v-else v-model="personInfo.loginName" clearable />-->
          <!--          </transition>-->
          <!--        </el-form-item>-->
          <el-form-item label="手机号：" prop="phone">
            <transition name="inOut" mode="out-in" appear>
              <div v-if="!personSwitch" class="tx-align-r w-100">
                {{ personInfo.phone }}
              </div>
              <el-input v-else v-model="personInfo.phone" clearable />
            </transition>
          </el-form-item>
          <!--        <el-form-item label="邮箱：" prop="mail">-->
          <!--          <transition name="inOut" mode="out-in" appear>-->
          <!--            <div v-if="!personSwitch" class="tx-align-r w-100">{{-->
          <!--              personInfo.mail-->
          <!--            }}</div>-->
          <!--            <el-input v-else v-model="personInfo.mail" clearable />-->
          <!--          </transition>-->
          <!--        </el-form-item>-->
          <!--        <el-form-item label="直接上级：">-->
          <!--          <transition name="inOut" mode="out-in" appear>-->
          <!--            <div v-if="!personSwitch" class="tx-align-r w-100">{{-->
          <!--              personInfo.leader-->
          <!--            }}</div>-->
          <!--            <el-input v-else v-model="personInfo.leader" clearable />-->
          <!--          </transition>-->
          <!--        </el-form-item>-->
          <!--        <el-form-item label="部门：">-->
          <!--          <transition name="inOut" mode="out-in" appear>-->
          <!--            <div v-if="!personSwitch" class="tx-align-r w-100">{{-->
          <!--              personInfo.dept-->
          <!--            }}</div>-->
          <!--            <el-input v-else v-model="personInfo.dept" clearable />-->
          <!--          </transition>-->
          <!--        </el-form-item>-->
          <!--        <el-form-item label="职务：">-->
          <!--          <transition name="inOut" mode="out-in" appear>-->
          <!--            <div v-if="!personSwitch" class="tx-align-r w-100">{{-->
          <!--              personInfo.position-->
          <!--            }}</div>-->
          <!--            <el-input v-else v-model="personInfo.position" clearable />-->
          <!--          </transition>-->
          <!--        </el-form-item>-->
        </el-form>
      </div>
      <div v-show="personSwitch" class="footer">
        <el-button size="small" @click="resetInfo">重置</el-button>
        <el-button type="primary" size="small" @click="saveInfo"
          >保存</el-button
        >
      </div>
    </div>
    <div class="info-box">
      <div class="title mg-b-15">
        <div class="left">
          <Lock class="svg-14 mg-r-5" />
          <span class="ft-s-13 ft-w-6">登录密码</span>
        </div>
        <div class="right">
          <el-switch
            v-model="passwordSwitch"
            size="small"
            inline-prompt
            width="45px"
            active-text="修改"
            inactive-text="修改"
            inactive-color="#999"
            @change="init"
          />
        </div>
      </div>
      <div v-show="passwordSwitch" class="content">
        <el-form
          ref="passwordRulesRef"
          label-position="left"
          label-width="100px"
          :model="passwordInfo"
          :rules="passwordRules"
          status-icon
        >
          <el-form-item label="旧密码：" prop="oldPassword">
            <el-input v-model="passwordInfo.oldPassword" clearable />
          </el-form-item>
          <el-form-item label="新密码：" prop="newPassword">
            <el-input v-model="passwordInfo.newPassword" clearable />
          </el-form-item>
          <el-form-item label="确认密码：" prop="confirmPassword">
            <el-input v-model="passwordInfo.confirmPassword" clearable />
          </el-form-item>
        </el-form>
      </div>
      <div v-show="passwordSwitch" class="footer">
        <el-button size="small" @click="resetPasswordInfo">清空</el-button>
        <el-button type="primary" size="small" @click="savePasswordInfo"
          >保存</el-button
        >
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.info-box {
  padding: 5px 8px;
  .title {
    @include box-size(100%, 35px);
    @include flex(row, space-between, center);
    border-bottom: 0.8px solid #dedede;

    > .left {
      @include flex(row, center, center);
    }
  }

  .content {
    .avatar {
      position: relative;
    }
    .avatar.edit:hover::after {
      content: '更换头像';
      display: block;
      cursor: pointer;
      position: absolute;
      top: 0;
      left: 0;
      bottom: 0;
      right: 0;
      background: rgba(0, 0, 0, 0.4);
      color: white;
      font-size: 12px;
      line-height: 35px;
    }
  }

  .footer {
    @include flex(row, flex-end, center);
    height: 45px;
  }
}

@media screen and (min-width: 100px) {
  .info-box {
    width: 80%;
  }
}

@media screen and (min-width: 1000px) {
  .info-box {
    width: 60%;
  }
}

@media screen and (min-width: 1500px) {
  .info-box {
    width: 40%;
  }
}
</style>
