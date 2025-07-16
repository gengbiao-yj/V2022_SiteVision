<!-- 数据管理 -->
<script lang="ts" setup>
import DictionaryList from '@/views/EnterpriseSettings/components/DictionaryList.vue';
import DictionaryValueList from '@/views/EnterpriseSettings/components/DictionaryValueList.vue';
import LayerSetting from '@/views/EnterpriseSettings/components/LayerSetting.vue';
import EnterpriseSet from '@/views/EnterpriseSettings/components/EnterpriseSet.vue';
import IndicatorConfig from '@/views/EnterpriseSettings/components/IndicatorConfig.vue';
import DisplayMode from '@/views/EnterpriseSettings/components/DisplayMode.vue';
import ExternallyHttpRequest from '@/views/EnterpriseSettings/components/ExternallyHttpRequest.vue';
import LogList from '@/views/EnterpriseSettings/components/LogList.vue';
import { basicStore } from '@/pinia';

const systemSettings = ref(basicStore.systemParams);
// 侧边菜单栏展开、折叠
const isAsideCollapse = ref(false);
const arg = [0, 160, 0];

// 侧边菜单项选中样式过渡
const tag = ref() as _HTMLDivElement;
const asideMenu = ref() as _HTMLDivElement;
let manageType = ref(0);
const asideMenuChange = (i: number) => {
  if (asideMenu.value && tag.value) {
    manageType.value = i;
    let currentLi = asideMenu.value.children[i] as HTMLDivElement;
    tag.value.style.transform = `translateY(${currentLi.offsetTop - 20}px)`;
  }
};
// 子组件集合
const isComponent = [
  EnterpriseSet,
  DictionaryList,
  DictionaryValueList,
  LayerSetting,
  IndicatorConfig,
  DisplayMode,
  ExternallyHttpRequest,
  LogList
];
</script>
<script lang="ts">
export default {
  name: 'EnterpriseSettings'
};
</script>

<template>
  <div class="Sys-Mg-root">
    <div class="Sys-Mg-content">
      <div
        v-collapseW:[arg]="!isAsideCollapse"
        class="content-aside"
        :class="{ 'aside-collapse': isAsideCollapse }"
      >
        <ul ref="asideMenu" class="aside-menu">
          <!--  v-pageAuth="'Dictionary'"-->
          <li @click="asideMenuChange(0)">
            <SetUp class="svg-16" />
            <span :class="{ 'primary-color': manageType === 0 }">{{
              $t(`enterpriseSet.enterpriseInfo`)
            }}</span>
          </li>
          <!--  v-pageAuth="'Dictionary'"-->
          <li @click="asideMenuChange(1)">
            <SetUp class="svg-16" />
            <span :class="{ 'primary-color': manageType === 1 }">{{
              $t(`enterpriseSet.dictionary`)
            }}</span>
          </li>
          <!--  v-pageAuth="'DictionaryData'"-->
          <li @click="asideMenuChange(2)">
            <SetUp class="svg-16" />
            <span :class="{ 'primary-color': manageType === 2 }">{{
              $t(`enterpriseSet.dictionaryVal`)
            }}</span>
          </li>
          <!--  v-pageAuth="'LayerWorkshop'"-->
          <li @click="asideMenuChange(3)">
            <SetUp class="svg-16" />
            <span :class="{ 'primary-color': manageType === 3 }">{{
              $t(`enterpriseSet.layerWorkshop`)
            }}</span>
          </li>
          <li @click="asideMenuChange(4)">
            <SetUp class="svg-16" />
            <span :class="{ 'primary-color': manageType === 4 }">{{
              $t(`enterpriseSet.indicatorConfig`)
            }}</span>
          </li>
          <li @click="asideMenuChange(5)">
            <SetUp class="svg-16" />
            <span :class="{ 'primary-color': manageType === 5 }">{{
              $t(`enterpriseSet.displayMode`)
            }}</span>
          </li>
          <li @click="asideMenuChange(6)">
            <SetUp class="svg-16" />
            <span :class="{ 'primary-color': manageType === 6 }">{{
              $t(`enterpriseSet.externallyHttpRequest`)
            }}</span>
          </li>
          <li @click="asideMenuChange(7)">
            <SetUp class="svg-16" />
            <span :class="{ 'primary-color': manageType === 7 }">{{
              $t(`enterpriseSet.logList`)
            }}</span>
          </li>
          <li ref="tag"></li>
        </ul>
      </div>
      <div
        :style="{
          '--offset-left':
            systemSettings.layoutType === 'EasyMap' ? '50px' : '0px'
        }"
        class="content-main"
      >
        <!-- content-aside 侧边工具栏展开折叠按钮 -->
        <svg
          v-rotateY:180="isAsideCollapse"
          class="icon svg-40"
          aria-hidden="true"
          @click="isAsideCollapse = !isAsideCollapse"
        >
          <use href="#icon-zuohua"></use>
        </svg>
        <!-- 企业设置项 -->
        <transition name="inOut" mode="out-in" appear>
          <component :is="isComponent[manageType]" />
        </transition>
      </div>
    </div>
    <sv-copyright-line />
  </div>
</template>

<style lang="scss" scoped>
.Sys-Mg-root {
  @include box-size(100%, 100%);
  background: #f1f1f1;
  .Sys-Mg-content {
    @include box-size(calc(100%), calc(100% - 43px));
    @include flex(row, flex-start, flex-start);
    margin: 0 auto;
    > div {
      border-radius: 5px;
      background: white;
      border: 1px #e1e1e1 solid;
    }
    .content-aside {
      @include box-size(160px, 100%);
      position: relative;
      overflow: hidden;
      .aside-menu {
        @include box-size(160px, 100%);
        padding: 20px 0px;
        position: relative;
        li {
          cursor: pointer;
          padding-left: 15px;
          height: 48px;
          font-size: 13px;
          color: #646464;
          @include flex(row, flex-start, center);
          > span {
            margin-left: 5px;
          }
        }
        li:last-child {
          @include box-size(calc(100% - 2px), 28px);
          @include primary-bg-color(0.2);
          border-left: 3px solid var(--primary-color);
          position: absolute;
          top: 30px;
          transition: all 0.3s ease-in-out;
        }
      }
    }

    .aside-collapse {
      margin-left: 8px;
      border-color: #f1f1f1;
    }

    .content-main {
      height: 100%;
      width: calc(100vw - 175px - var(--offset-left));
      margin-left: 5px;
      flex: 1;
      position: relative;
      > svg {
        position: absolute;
        left: -32px;
        top: calc(50% - 20px);
        cursor: pointer;
      }
    }
  }
}
</style>
