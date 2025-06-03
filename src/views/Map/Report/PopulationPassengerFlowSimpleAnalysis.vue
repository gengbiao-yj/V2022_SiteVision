<script setup lang="ts">
import { getPopulationDataByLocation } from '@/apis/user';

const props = defineProps({
  location: {
    type: String,
    required: true
  }
});
const list = ref([
  {
    title: '工作人口',
    number: '14,000',
    key: 'work',
    background: 'linear-gradient(to right, #fdb456 0%, #fb7c72 100%)',
    fillColor: '#fb7c72',
    icon1: 'handbag'
  },
  {
    title: '居住人口',
    number: '7,000',
    key: 'home',
    background: 'linear-gradient(to right, #848ff7 0%, #6b71fc 100%)',
    fillColor: '#6b71fc',
    icon1: 'city-one'
  },
  {
    title: '学生人口',
    number: '14,000',
    key: 'school',
    background: 'linear-gradient(to right, #55e492 0%, #19dc93 100%)',
    fillColor: '#19dc93',
    icon1: 'school'
  },
  {
    title: '工作日客流',
    number: '7,000',
    key: 'weekday',
    background: 'linear-gradient(to right, #5ec6f2 0%, #4eacf6 100%)',
    fillColor: '#4eacf6',
    icon1: 'laptop'
  },
  {
    title: '节假日客流',
    number: '14,000',
    key: 'weekend',
    background: 'linear-gradient(to right, #f98c68 0%, #fc5d88 100%)',
    fillColor: '#fc5d88',
    icon1: 'luggage'
  }
]);
const geoData = ref({});
const visible = ref(false);

getPopulationDataByLocation({
  location: Array.isArray(props.location)
    ? JSON.stringify(props.location)
    : props.location
}).then(res => {
  const { code, data } = res;
  if (code === 200) {
    list.value.forEach(item => {
      item.number = data.sum[item.key];
    });
    geoData.value = data.data;
    visible.value = true;
  }
});
</script>
<script lang="ts">
export default {
  name: 'PopulationPassengerFlowSimpleAnalysis'
};
</script>

<template>
  <div class="root-container">
    <el-row v-if="visible">
      <el-col v-for="(item, i) in list" :key="i" :span="8">
        <div class="root-container">
          <div class="tag" :style="{ background: item.background }">
            <span>{{ item.title }}</span>
            <span>{{ item.number }}</span>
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
    border-radius: 15px;
    color: #fff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    padding: 20px 10px 20px 10px;
    position: relative;

    > span:nth-child(1) {
      font-size: 15px;
    }
    > span:nth-child(2) {
      font-size: 22px;
    }
  }
}
</style>
