<script setup lang="ts">
import { getTrafficDataByLocation } from '@/apis/user';

const props = defineProps({
  location: {
    type: String,
    required: true
  }
});
const list = ref([]);
const visible = ref(false);
getTrafficDataByLocation({
  location: Array.isArray(props.location)
    ? JSON.stringify(props.location)
    : props.location
}).then(res => {
  const { code, data } = res;
  if (code === 200) {
    list.value = data;
    visible.value = true;
  }
});
</script>
<script lang="ts">
export default {
  name: 'TrafficSimpleAnalysis'
};
</script>

<template>
  <div class="root-container">
    <el-row v-if="visible">
      <el-col v-for="(item, i) in list" :key="i" :span="8">
        <div class="root-container">
          <div class="tag">
            <svg class="icon svg-30" aria-hidden="true">
              <use
                :href="['#qichepiao', '#ditiepiao', '#tingchechang'][i]"
              ></use>
            </svg>
            <!--            <span>{{ item.typeName }}</span>-->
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
    border-radius: 15px;
    border: 1px solid #e5e6e8;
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
