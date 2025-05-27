<!-- 报告内容，缓冲区、等时圈、自定义商圈报告 -->
<script setup lang="ts">
import AreaInfo from '@/views/Map/Report/AreaInfo.vue';
import BusinessDistrictAnalysis from '@/views/Map/Report/BusinessDistrictAnalysis.vue';
import PopulationPassengerFlowAnalysis from '@/views/Map/Report/PopulationPassengerFlowAnalysis.vue';
import TrafficAnalysis from '@/views/Map/Report/TrafficAnalysis.vue';
import CompetitiveAnalysis from '@/views/Map/Report/CompetitiveAnalysis.vue';
import mapboxgl from 'mapbox-gl';
import { AMAP } from '@/plugin/Axios/config';
import { getArea, storage } from '@/utils';
import { basicStore } from '@/pinia';
import axios from 'axios';
import html2canvas from 'html2canvas';

mapboxgl.accessToken = AMAP.AMAP_ACCESSTOKEN;

const userInfo = basicStore.getUserInfo();
const printing = ref(false);
const _lng = ref(0);
const _lat = ref(0);
const _location = ref([]);
const _visible = ref(false);
const _address = ref('');
const _reportType = ref('');
const area = ref('');
const currentDate = ref('');
// 获取年月日 xxxx-xx-xx
const date = new Date();
const year = date.getFullYear();
const month = date.getMonth() + 1;
const day = date.getDate();
currentDate.value = `${year}-${month}-${day}`;
const colors = [
  '#106ffc',
  '#f893f8',
  '#7891b7',
  '#fcac5c',
  '#49d6f8',
  '#7cef03',
  '#ffff3a',
  '#4d914d',
  '#fc10f0'
];
const adcode = ref('');
provide('colors', colors);
provide('adcode', adcode);
const reportLngLat = storage.getSession('reportLngLat').value;
_address.value = reportLngLat.address;
_reportType.value = reportLngLat.reportType;
_lng.value = parseFloat(reportLngLat.lng);
_lat.value = parseFloat(reportLngLat.lat);
_location.value = Array.isArray(reportLngLat.location)
  ? JSON.stringify(reportLngLat.location)
  : reportLngLat.location;
area.value = getArea(JSON.parse(_location.value)[0]);
axios
  .get('https://restapi.amap.com/v3/geocode/regeo', {
    params: {
      key: AMAP.AMAP_WEBKEY,
      location: [_lng.value, _lat.value].join(',')
    }
  })
  .then(res => {
    const { status, regeocode } = res.data as any;
    if (status === '1') {
      adcode.value = regeocode.addressComponent.adcode;
      _visible.value = true;
    }
  });

//下载图片
const dataURLToBlob = (dataurl: string) => {
  //ie 图片转格式
  const arr = dataurl.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
};

// 导出
const downloadReport = () => {
  printing.value = true;
  const ti = setTimeout(() => {
    let canvasID = document.getElementById('imageWrapper');
    const width = canvasID.clientWidth;
    const offsetX = (window.screen.availWidth - width) / 2;
    let a = document.createElement('a');
    html2canvas(canvasID, {
      x: -offsetX,
      y: 0,
      width: window.screen.availWidth, //canvasID.clientWidth,
      height: canvasID.clientHeight,
      windowWidth: canvasID.clientWidth,
      windowHeight: window.screen.availHeight,
      useCORS: true, // 允许图片跨域
      taintTest: true, // 在渲染前测试图片
      ignoreElements: element => {
        // 忽略不被绘制的dom元素
        return element.className === 'downloadExcel';
      },
      scale: 2
    })
      .then(canvas => {
        let dom = document.body.appendChild(canvas);
        dom.style.display = 'none';
        a.style.display = 'none';
        document.body.removeChild(dom);
        let blob = dataURLToBlob(dom.toDataURL('image/png'));
        a.setAttribute('href', URL.createObjectURL(blob));
        a.setAttribute('download', '商圈报告.png');
        document.body.appendChild(a);
        a.click();
        URL.revokeObjectURL(blob);
        document.body.removeChild(a);
      })
      .finally(() => {
        printing.value = false;
      });
    clearTimeout(ti);
  }, 50);
};

// 打印
const printReport = () => {
  window.print();
};
</script>
<script lang="ts">
export default {
  name: 'LayerFeaturesItemReport'
};
</script>

<template>
  <div v-if="_visible" v-loading="printing" class="report-dialog">
    <div class="report-btn-container">
      <el-button type="primary" size="small" @click="downloadReport"
        >导 出</el-button
      >
      <el-button type="primary" size="small" @click="printReport"
        >打 印</el-button
      >
    </div>
    <div class="report-container-root">
      <div id="imageWrapper" class="report-container">
        <!-- 封面 -->
        <div class="report-cover">
          <span class="mg-b-40">商圈分析报告</span>
          <span class="mg-b-10 mg-l-30">商圈类型：{{ _reportType }}</span>
          <span class="mg-b-10 mg-l-30">商圈面积：{{ area }}</span>
          <span class="mg-b-10 mg-l-30">报告时间：{{ currentDate }}</span>
          <span v-show="false">{{ userInfo.cusName }}</span>
          <span>地址：{{ _address }}</span>
        </div>
        <!-- 区域信息 -->
        <el-card class="mg-t-20" shadow="hover" style="width: 100%">
          <el-row class="mg-b-15">
            <el-image
              class="mg-r-10"
              :src="require('@/assets/img/report/send-one.png')"
              style="width: 30px"
            />
            <span class="ft-s-20" style="color: #0033cc">区域信息</span>
          </el-row>
          <AreaInfo :lat="_lat" :lng="_lng" />
        </el-card>
        <!-- 商圈分析 -->
        <el-card class="mg-t-20" shadow="hover" style="width: 100%">
          <el-row class="mg-b-15">
            <el-image
              class="mg-r-10"
              :src="require('@/assets/img/report/shopping.png')"
              style="width: 30px"
            />
            <span class="ft-s-20" style="color: #0033cc">商圈分析</span>
          </el-row>
          <BusinessDistrictAnalysis
            :lat="_lat"
            :lng="_lng"
            :location="_location"
          />
        </el-card>
        <!-- 人口与客流分析 -->
        <el-card class="mg-t-20" shadow="hover" style="width: 100%">
          <el-row class="mg-b-15">
            <el-image
              class="mg-r-10"
              :src="require('@/assets/img/report/peoples.png')"
              style="width: 30px"
            />
            <span class="ft-s-20" style="color: #0033cc">人口与客流分析</span>
          </el-row>
          <PopulationPassengerFlowAnalysis :location="_location" />
        </el-card>
        <!-- 交通分析 -->
        <el-card class="mg-t-20" shadow="hover" style="width: 100%">
          <el-row class="mg-b-15">
            <el-image
              class="mg-r-10"
              :src="require('@/assets/img/report/taxi.png')"
              style="width: 30px"
            />
            <span class="ft-s-20" style="color: #0033cc">交通分析</span>
          </el-row>
          <TrafficAnalysis :lat="_lat" :lng="_lng" :location="_location" />
        </el-card>
        <!-- 竞争分析 -->
        <el-card class="mg-t-20" shadow="hover" style="width: 100%">
          <el-row class="mg-b-15">
            <el-image
              class="mg-r-10"
              :src="require('@/assets/img/report/balance-two.png')"
              style="width: 30px"
            />
            <span class="ft-s-20" style="color: #0033cc">竞争分析</span>
          </el-row>
          <CompetitiveAnalysis :lat="_lat" :lng="_lng" :location="_location" />
        </el-card>
        <!-- 结尾 -->
        <div class="report-end">
          <span>感谢使用</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@media print {
  .report-btn-container {
    display: none;
  }
}
.report-dialog {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;

  .report-btn-container {
    position: absolute;
    top: 20px;
    right: 30px;
  }

  .report-container-root {
    width: 100vw;
    height: 100vh;
    overflow-y: auto;
    //margin: -60px 20px -30px;
  }
  .report-container {
    width: 1366px;
    height: auto;
    //overflow-y: auto;
    margin: 0 auto;
    padding: 0 20px;
    //background-color: #efefef;

    // 封面
    .report-cover {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      background-image: url('../../../assets/img/report/bg.jpg');
      height: calc(1080px * 1366px / 1920px);
      position: relative;
      > span {
        font-size: 28px;
        color: #fff;
        font-weight: 600;
        text-align: left;
        min-width: 300px;
      }

      > span:nth-child(1) {
        font-size: 48px;
        min-width: 200px;
      }

      > span:nth-child(5),
      span:nth-child(6) {
        width: 100%;
        text-align: center;
        position: absolute;
        font-size: 20px;
      }

      > span:nth-child(5) {
        bottom: 60px;
      }

      > span:nth-child(6) {
        bottom: 30px;
      }
    }

    // 结尾
    .report-end {
      margin-top: 20px;
      background-image: url('../../../assets/img/report/report_end.png');
      height: 687px;
      position: relative;

      > span {
        color: white;
        font-size: 60px;
        position: absolute;
        bottom: 310px;
        left: 30px;
        letter-spacing: 10px;
      }
    }
  }
}
</style>
