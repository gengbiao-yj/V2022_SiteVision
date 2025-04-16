<!-- name:上下布局 -->
<script lang="ts" setup>
import { basicStore } from '@/pinia';
import { isIframe } from '@/utils';

const { getUserInfo } = basicStore;
const userInfo = getUserInfo();
const userName = ref(userInfo.userName);
const router = useRouter();

const icon1 = require('@/assets/img/logo3.png');
const icon2 = require('@/assets/img/logo2.png');
const icon = ref(icon2);

// 监视路由变化
watch(
  () => router.currentRoute.value.path,
  () => {
    if (router.currentRoute.value.path === '/Main/MainMap') {
      icon.value = icon2;
    } else {
      icon.value = icon1;
    }
  }
);

// 退出系统
const quitSystem = () => {
  ElMessageBox.confirm('是否要退出登录？', '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(() => {
      router.replace(`/Login`);
      localStorage.clear();
      sessionStorage.clear();
    })
    .catch(e => {
      console.log(e);
    });
};

const _isIframe = ref<boolean>(isIframe());
</script>
<script lang="ts">
export default {
  name: 'LayoutEasyMap'
};
</script>

<template>
  <div>
    <el-container>
      <el-aside v-if="!_isIframe" width="50px">
        <div class="main-aside-icon" @click="router.push('/Main/MainMap')">
          <el-image style="width: 34px" fit="contain" :src="icon" />
        </div>
        <div class="main-aside-menu"></div>
        <div class="main-aside-personal">
          <!-- 用户操作 -->
          <el-popover
            placement="right-end"
            title=""
            :width="200"
            trigger="hover"
            :hide-after="120"
            transition="el-zoom-in-top"
            popper-class="header-option-popover"
          >
            <template #reference>
              <div class="svg-item svg-bg">
                <img
                  src="../../../public/resource/imgs/schoolboy.png"
                  class="svg-38"
                />
              </div>
            </template>
            <div class="user-option">
              <div class="user-option-header">
                <span class="avatar-box"
                  ><img
                    src="../../../public/resource/imgs/schoolboy.png"
                    class="svg-38"
                /></span>
                <span class="user-name">{{ userName }}</span>
              </div>
              <div class="user-option-list">
                <!-- 个人信息 -->
                <div
                  v-pageAuth="'Personal'"
                  @click.stop="router.push('/Main/AccountSetting')"
                >
                  <User class="svg-16" />
                  <span>{{ $t(`system.personInfo`) }}</span>
                </div>
                <!-- 企业设置 -->
                <div
                  v-pageAuth="'EnterpriseSetting'"
                  @click.stop="router.push('/Main/EnterpriseSettings')"
                >
                  <OfficeBuilding class="svg-16" />
                  <span>{{ $t(`SMS.dataManagement`) }}</span>
                </div>
                <!-- 图层工坊（新方案：挪到企业设置里） -->
                <div
                  v-if="false"
                  v-pageAuth="'LayerWorkshop'"
                  @click.stop="router.push('/Main/LayerWorkshop')"
                >
                  <Files class="svg-16" />
                  <span>{{ $t(`SMS.layerWorkshop`) }}</span>
                </div>
                <!-- 退出系统 -->
                <div @click="quitSystem">
                  <SwitchButton class="svg-16" />
                  <span>{{ $t(`system.quitSystem`) }}</span>
                </div>
              </div>
            </div>
          </el-popover>
        </div>
      </el-aside>
      <el-main>
        <div
          class="main-container"
          :style="{ padding: _isIframe ? '0px' : '5px' }"
        >
          <router-view v-slot="{ Component }">
            <transition name="fade-transform" mode="out-in" appear>
              <component :is="Component"></component>
            </transition>
          </router-view>
        </div>
      </el-main>
    </el-container>
  </div>
</template>

<style scoped lang="scss">
.el-aside {
  background-color: var(--primary-color);

  .main-aside-icon {
    height: 80px;
    padding: 8px;
    cursor: pointer;
  }
  .main-aside-menu {
    height: calc(100vh - 80px - 80px);
  }
  .main-aside-personal {
    height: 80px;
    padding: 6px;
  }
}
.el-main {
  padding: 0px;
  position: relative;

  .main-container {
    @include box-size(100%, 100vh);
    background: #f1f1f1;
    //padding: 5px;
  }
}

.svg-item {
  @include box-size(38px, 38px);
  @include flex(row, center, center);
  border-radius: 999px;
  cursor: pointer;
  position: relative;
  margin-right: 4px;
  transition: all 0.2s ease-in-out;
  color: #070707;
  overflow: hidden;

  &:hover {
    transition: all 0.3s ease;
    transform: rotate(15deg);
  }

  &:last-child {
    margin-right: 5px;
  }
}

.user-option {
  border-radius: 5px;
  overflow: hidden;
  .user-option-header {
    background: #fafafa;
    padding-left: 10px;
    @include box-size(100%, 45px);
    @include flex(row, flex-start, center);
    .avatar-box {
      border-radius: 999px;
      background: #e9e5e5;
      border-radius: 6px;
      overflow: hidden;
      @include box-size(36px, 36px);
      @include flex(row, center, center);
    }
    .user-name {
      margin-left: 8px;
      height: 36px;
      text-align: left;
      line-height: 36px;
      color: #333;
      font-weight: bold;
    }
  }

  .user-option-list {
    width: 100%;
    min-height: 100px;
    background: white;
    padding: 8px 0;
    @include flex(column, flex-start, center);
    > div {
      height: 35px;
      width: 100%;
      padding: 0 15px;
      cursor: pointer;
      color: #666;
      position: relative;
      &:hover {
        color: var(--primary-color);
        transition: all 0.3s ease-in-out;
      }
      &:hover::after {
        content: '';
        position: absolute;
        top: 0;
        right: 0;
        bottom: 0;
        left: 0;
        background: var(--primary-color);
        opacity: 0.18;
        transition: all 0.3s ease-in-out;
      }

      @include flex(row, flex-start, center);
      > svg {
        margin-right: 5px;
      }
      > span {
        width: calc(100% - 30px);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 14px;
        letter-spacing: 1px;
      }
    }
  }
}
</style>
