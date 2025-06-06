<!-- 数据分析入口 -->
<script setup lang="ts">
import ToolIcon from '@/views/Map/components/ToolIcon.vue';

const router = useRouter();
const route = useRoute();
const routeName = computed(() => route.name);
</script>
<script lang="ts">
export default {
  name: 'DataAnalysis'
};
</script>
<template>
  <div class="root-container">
    <router-view></router-view>
    <!-- 城市洞察 -->
    <toolIcon
      :checked="routeName === 'UrbanInsight'"
      tooltip="城市洞察"
      svg="#city-one"
      :top="65"
      striangle="left-top"
      @toolClick="router.push({ name: 'UrbanInsight' })"
    >
    </toolIcon>
    <!-- 商圈规划 -->
    <toolIcon
      :checked="routeName === 'BusinessPlanning'"
      tooltip="商圈规划"
      svg="#map-distance-ha3fg393"
      :top="110"
      striangle="left-top"
      @toolClick="router.push({ name: 'BusinessPlanning' })"
    >
    </toolIcon>
  </div>
</template>

<style scoped lang="scss">
.root-container {
  width: 100%;
  height: 100%;
  position: relative;
}
</style>
