<script setup lang="ts">
import { getCompetitorDataByLocation } from '@/apis/user';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';

const props = defineProps({
  location: {
    type: String,
    required: true
  },
  cusNo: {
    type: String,
    required: true
  }
});
const list = ref([]);
const visible = ref(false);
const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL.split('.cn/');
const fileUrl = `${baseURLArr[0]}.cn/`;

getCompetitorDataByLocation({
  location: Array.isArray(props.location)
    ? JSON.stringify(props.location)
    : props.location,
  cusNo: props.cusNo
}).then(res => {
  const { code, data } = res;
  if (code === 200) {
    list.value = data.competitor;
    visible.value = true;
  }
});
</script>
<script lang="ts">
export default {
  name: 'CompetitiveSimpleAnalysis'
};
</script>

<template>
  <div class="root-container">
    <el-row v-if="visible">
      <el-col v-for="(item, i) in list" :key="i" :span="8">
        <div class="root-container">
          <div class="tag">
            <el-image :src="fileUrl + '/' + item.storeIcon" />
            <span>{{ item.count }}个</span>
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped lang="scss">
.root-container {
  overflow: hidden;

  .tag {
    width: calc(100% - 10px);
    height: 125px;
    margin: 0 0 10px 0;
    border: 1px solid #e5e6e8;
    border-radius: 15px;
    color: #454545;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    padding: 20px 10px 20px 10px;
    position: relative;

    > span:nth-child(1) {
      //font-size: 15px;
      font-size: 22px;
    }
    > span:nth-child(2) {
      font-size: 22px;
    }
  }
}
</style>
