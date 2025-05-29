<script lang="ts" setup>
import HandleUserLogin from '@/views/components/Login/HandleUserLogin.vue';
import HandlePhoneLogin from '@/views/components/Login/HandlePhoneLogin.vue';
import HandleSignIn from '@/views/components/Login/HandleSignIn.vue';
import { isIframe } from '@/utils';

const logo = require('@/assets/img/logo.png');
const isSignIn = ref<boolean>(false);
const _isIframe = ref<boolean>(isIframe());
/*  计算 tabs 指示条位置
------------------------------------------------ */
onMounted(() => {
  calcuActiveBarPos(0);
});
const activeIndex = ref<number>(0);
const tabsItemBox = ref<HTMLDivElement | null>(null);
const tabsActiveBar = ref<HTMLSpanElement | null>(null);
const calcuActiveBarPos = (index: number) => {
  activeIndex.value = index;
  const boxel = tabsItemBox.value!;
  if (boxel.children.length > 0) {
    const activeTabsItem = boxel.children[index] as HTMLSpanElement;
    const offsetX = activeTabsItem.offsetLeft;
    let activeBarLength = activeTabsItem.clientWidth;
    const activeBar = tabsActiveBar.value!;
    activeBar.style.transform = `translate(${offsetX}px)`;
    // 页面初始化完成后加入动画
    if (activeBar.style.width > '10px') {
      activeBar.style.transition = '0.3s ease-in-out';
    }
    activeBar.style.width = `${activeBarLength}px`;
  }
};

/*  登录方式切换
------------------------------------------------ */
const barClick = (i: number) => {
  calcuActiveBarPos(i);
};
</script>
<script lang="ts">
export default {
  name: 'BaseLogin'
};
</script>

<template>
  <div v-show="!_isIframe" class="login-root">
    <div class="content-box">
      <div class="left-box">
        <div class="slogan-title">
          拥抱大数据，充分结合人工智能
          <p class="large">高效解决选址问题</p>
        </div>
      </div>
      <div class="right-box">
        <div class="login-form">
          <el-image class="logo-img" fit="contain" :src="logo" />
          <!-- title -->
          <h1 class="login-title">{{ isSignIn ? '注册' : '欢迎登录址见' }}</h1>
          <!-- tabs -->
          <div v-show="!isSignIn" class="tabs">
            <div ref="tabsItemBox" class="tabs-item-box">
              <span class="tabs-item" @click="barClick(0)">密码登录</span>
              <span class="tabs-item" @click="barClick(1)">手机验证码登录</span>
            </div>
            <span ref="tabsActiveBar" class="tabs-active-bar"></span>
          </div>
          <!-- 密码登录 -->
          <HandleUserLogin
            v-show="activeIndex === 0 && !isSignIn"
            @sign-in="isSignIn = true"
          />
          <!-- 手机号登录 -->
          <HandlePhoneLogin
            v-show="activeIndex === 1 && !isSignIn"
            @sign-in="isSignIn = true"
          />
          <!-- 注册 -->
          <HandleSignIn v-show="isSignIn" @sign-in="isSignIn = false" />
        </div>
        <div class="advice-msg">建议使用谷歌浏览器</div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.login-root {
  background: #e3f2ff;
  @include box-size(100vw, 100vh);

  &::v-deep {
    .el-form-item__label:before {
      display: none !important;
    }
  }

  .content-box {
    @include box-size(1100px, 682px);
    @include abs-position(true);
    text-align: center;
    max-height: 80%;
    overflow: hidden;
    padding: 14px;
    transform-origin: 0 0;
    background: #fff;
    box-shadow: 0 15px 19px 0 rgb(12 52 107 / 6%);
    border-radius: 16px;

    & > div {
      display: inline-block;
      position: relative;
      @include box-size(50%, 100%);
    }

    .left-box {
      border-radius: 16px;
      overflow: hidden;
      background: {
        image: url('../../public/resource/imgs/loginCard.png');
        repeat: no-repeat;
        size: 90% auto;
        position: 50% 60%;
        color: #579bff;
      }

      .slogan-title {
        position: absolute;
        top: 12%;
        width: 100%;
        text-align: center;
        font-size: 26px;
        font-family: PingFangSC-Semibold, PingFang SC;
        font-weight: 600;
        color: #fff;

        .large {
          letter-spacing: 6px;
          font-size: 40px;
          margin-top: 8px;
        }
      }
    }

    .right-box {
      .login-form {
        width: 100%;
        text-align: left;
        color: rgba(13, 22, 46, 0.8);
        padding: 0 80px;
        @include abs-position(true);

        .logo-img {
          width: 150px;
          margin-left: calc(50% - 75px);
          margin-bottom: 40px;
        }

        .login-title {
          color: #0d162e;
          font: {
            size: 24px;
            weight: bold;
          }
          padding-bottom: 20px;
        }

        .tabs {
          margin-bottom: 20px;
          border-bottom: 2px solid #f7f7f7;
          position: relative;
          width: 100%;

          .tabs-item-box {
            width: 100%;
            @include flex(row, space-around, center);
          }

          .tabs-item {
            text-align: center;
            font-size: 16px;
            padding: 10px 0;
            cursor: pointer;
          }

          .tabs-active-bar {
            position: absolute;
            bottom: -1px;
            background: #3585ff;
            height: 2px;
            min-width: 5px;
          }

          //&:deep(.el-button--primary) {
          //  margin: 15px auto 0 !important;
          //  width: 80% !important;
          //}
        }
      }

      .advice-msg {
        width: 100%;
        text-align: center;
        position: absolute;
        bottom: 0;
        font: {
          size: 12px;
          weight: 400;
          family: PingFangSC-Regular, PingFang SC;
        }
        color: #999;
      }
    }
  }
}
</style>
