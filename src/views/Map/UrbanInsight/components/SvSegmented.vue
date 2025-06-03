<template>
  <div class="horizontal-scroller">
    <button
      class="scroll-button left"
      :disabled="!canScrollLeft"
      @click="scrollLeft"
    >
      &lt;
    </button>

    <div ref="scrollContainer" class="scroll-container">
      <div class="scroll-content">
        <slot></slot>
      </div>
    </div>

    <button
      class="scroll-button right"
      :disabled="!canScrollRight"
      @click="scrollRight"
    >
      &gt;
    </button>
  </div>
</template>

<script setup>
const scrollContainer = ref(null);
const scrollPosition = ref(0);
const containerWidth = ref(0);
const contentWidth = ref(0);

const canScrollLeft = computed(() => scrollPosition.value > 0);
const canScrollRight = computed(() => {
  return scrollPosition.value < contentWidth.value - containerWidth.value;
});

const scrollLeft = () => {
  if (!canScrollLeft.value) return;

  scrollPosition.value = Math.max(0, scrollPosition.value - 200);
  scrollContainer.value.scrollTo({
    left: scrollPosition.value,
    behavior: 'smooth'
  });
};

const scrollRight = () => {
  if (!canScrollRight.value) return;

  scrollPosition.value = Math.min(
    contentWidth.value - containerWidth.value,
    scrollPosition.value + 200
  );
  scrollContainer.value.scrollTo({
    left: scrollPosition.value,
    behavior: 'smooth'
  });
};

const updateDimensions = () => {
  if (scrollContainer.value) {
    containerWidth.value = scrollContainer.value.clientWidth;
    contentWidth.value = scrollContainer.value.scrollWidth;
    scrollPosition.value = scrollContainer.value.scrollLeft;
  }
};

onMounted(() => {
  updateDimensions();
  window.addEventListener('resize', updateDimensions);
  scrollContainer.value.addEventListener('scroll', () => {
    scrollPosition.value = scrollContainer.value.scrollLeft;
  });
});

onUnmounted(() => {
  window.removeEventListener('resize', updateDimensions);
  if (scrollContainer.value) {
    scrollContainer.value.removeEventListener('scroll', () => {
      scrollPosition.value = scrollContainer.value.scrollLeft;
    });
  }
});

// 组件暴露方法
defineExpose({
  updateDimensions
});
</script>
<script>
export default {
  name: 'SvSegmented'
};
</script>

<style scoped>
.horizontal-scroller {
  display: flex;
  align-items: center;
  gap: 0;
  width: 100%;
  border-radius: 5px;
  border: 1px solid #e0e0e0;
}

.scroll-container {
  flex: 1;
  overflow-x: auto;
  scroll-behavior: smooth;
  -ms-overflow-style: none; /* IE and Edge */
  scrollbar-width: none; /* Firefox */
}

.scroll-container::-webkit-scrollbar {
  display: none; /* Chrome, Safari and Opera */
}

.scroll-content {
  display: inline-flex;
  gap: 0;
  white-space: nowrap;
  background-color: #fff;
}

.scroll-button {
  width: 24px;
  height: 32px;
  border: none;
  background-color: #e5e5e5;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.scroll-button:hover:not(:disabled) {
  background-color: #bebebe;
}

.scroll-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.scroll-button.left {
  margin-right: 8px;
  border-top-left-radius: 5px;
  border-bottom-left-radius: 5px;
}

.scroll-button.right {
  margin-left: 8px;
  border-top-right-radius: 5px;
  border-bottom-right-radius: 5px;
}
</style>
