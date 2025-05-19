<script setup lang="ts">
import PopulationPassengerFlowAnalysisItem from '@/views/Map/Report/PopulationPassengerFlowAnalysisItem.vue';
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
    title: '节假日及周末客流',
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
  location: props.location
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
  name: 'PopulationPassengerFlowAnalysis'
};
</script>

<template>
  <div class="root-container">
    <el-row v-if="visible">
      <el-col v-for="(item, i) in list" :key="i" :span="8">
        <PopulationPassengerFlowAnalysisItem
          :item="item"
          :location="props.location"
          :geo-data="geoData"
        />
      </el-col>
    </el-row>
  </div>
</template>

<style scoped lang="scss">
.root-container {
}
</style>
