<!-- name:版权标注 -->
<script setup>
// import { ref } from 'vue';

// const year = ref(new Date().getFullYear());
</script>
<script>
export default {
  name: 'SvCopyrightLine'
};
</script>

<template>
  <div>
    <!--    <span>Copyright© SitesVision X {{ year }}</span>-->
    <span>©Partner Soft Technology Co., Ltd. all rights reserved</span>
  </div>
</template>

<style scoped lang="scss">
div {
  width: 100%;
  height: 35px;
  //position: absolute;
  //bottom: 5px;
  //left: 5px;
  margin: 4px auto;
  background: white;
  border-radius: 5px;
  border: 1px dashed #d0d0d0;
  @include flex(row, center, center);
  font-size: 13px;
  color: #333;
}
</style>
