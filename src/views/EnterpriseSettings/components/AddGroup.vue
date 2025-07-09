<!-- 新增群组 -->
<script setup lang="ts">
import type { InputInstance } from 'element-plus';
import { getGroupList, saveGroupSort, delLayerGroup } from '@/apis/user';
import { basicStore } from '@/pinia';
import * as vuedraggable from 'vuedraggable';

const props = defineProps({
  modelValue: {
    type: Boolean,
    required: true
  }
});
const emit = defineEmits(['update:modelValue', 'updateGroup']);
const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val)
});
const dragOptions = reactive({
  animation: 600,
  group: {
    name: 'description',
    pull: 'clone',
    put: true
  },
  sort: true
});

const userInfo = basicStore.getUserInfo();
watch(
  () => visible.value,
  val => {
    if (val) {
      getGroupList({
        cusNo: userInfo.cusNo
      }).then(res => {
        const { code, data } = res;
        if (code === 200) {
          list.value = data.map((item: any) => {
            return {
              ...item,
              isSearch: item.isSearch === 1
            };
          });
        }
      });
    }
  }
);

const inputVisible = ref<boolean>(false); // 输入框是否显示
const newGroupName = ref<string>(''); // 新增群组名称
const InputRef = ref<InputInstance>();
type GroupItem = {
  groupName: string; // 群组名称
  cusNo: string; // 群组名称
  isSearch: 0 | 1; // 是否支持搜索
  sortNo: number; // 排序号
  id: number;
};
const list = ref<GroupItem[]>([]); // 群组列表

// 新增-输入群组名称
const showInput = () => {
  inputVisible.value = true;
  nextTick(() => {
    InputRef.value!.input!.focus();
  });
};

// 新增-输入群组名称-确认
const handleInputConfirm = () => {
  if (newGroupName.value) {
    list.value.push({
      id: 0,
      groupName: newGroupName.value,
      isSearch: 0,
      sortNo: list.value.length + 1,
      cusNo: userInfo.cusNo
    });
  }
  inputVisible.value = false;
  newGroupName.value = '';
};

// 移除群组
const handleClose = (e: GroupItem) => {
  const i = list.value.findIndex(item => item.id === e.id);
  list.value.splice(i, 1);
  delLayerGroup({
    groupId: e.id
  });
};

// 保存群组列表数据
const handleSave = () => {
  const data = JSON.parse(JSON.stringify(list.value));
  data.forEach((item: GroupItem, index: number) => {
    item.sortNo = index + 1;
    item.isSearch = item.isSearch ? 1 : 0;
  });
  saveGroupSort(data).then(res => {
    if (res.code === 200) {
      ElMessage.success('保存成功');
      emit('updateGroup');
      visible.value = false;
    } else {
      ElMessage.error('保存失败');
    }
  });
};
</script>
<script lang="ts">
export default {
  name: 'AddGroup'
};
</script>

<template>
  <!-- 编辑、新建图层 -->
  <el-dialog v-model="visible" width="800px" :show-close="false">
    <template #header>
      <div class="dialog-header">
        <span>编辑群组</span>
        <el-button
          size="small"
          style="margin-left: auto"
          @click="visible = false"
          >关闭</el-button
        >
        <el-button
          v-log-operation="{
            type: '编辑群组列表',
            pageCode: 'EnterpriseSettings',
            pageName: '图层工坊',
            objectId: 0
          }"
          size="small"
          type="primary"
          @click="handleSave"
          >确认</el-button
        >
      </div>
    </template>
    <div class="group-tag-container">
      <vuedraggable
        v-bind="dragOptions"
        item-key="sortNo"
        :list="list"
        :sort="true"
      >
        <template #item="{ element }">
          <div
            style="
              margin-right: 10px;
              cursor: move;
              margin-bottom: 10px;
              width: calc(50% - 10px);
            "
          >
            <el-input
              v-if="element.isEdit"
              v-model="element.groupName"
              class="mg-r-10"
              placeholder="回车确认编辑"
              size="small"
              style="width: 100%"
              @keyup.enter="element.isEdit = false"
              @blur="element.isEdit = false"
            />
            <el-tag
              v-else
              closable
              :disable-transitions="false"
              @close="handleClose(element)"
            >
              <span
                style="cursor: pointer; margin-right: 5px; color: #d2801b"
                @click="element.isEdit = true"
                ><svg class="icon svg-14"><use href="#pencil"></use></svg
              ></span>
              <span style="font-weight: 600; color: #222">{{
                element.groupName
              }}</span>
              <span style="height: 15px; margin-right: 3px">（</span>
              <el-checkbox
                v-model="element.isSearch"
                size="small"
              ></el-checkbox>
              <span> 是否支持搜索</span>
              <span style="height: 15px; margin-left: 3px">）</span>
            </el-tag>
          </div>
        </template>
        <template #footer>
          <el-input
            v-if="inputVisible"
            ref="InputRef"
            v-model="newGroupName"
            placeholder="回车新增"
            size="small"
            style="width: calc(50% - 10px); margin-bottom: 10px"
            @keyup.enter="handleInputConfirm"
            @blur="handleInputConfirm"
          />
          <el-button
            v-else
            class="button-new-tag"
            size="small"
            style="width: calc(50% - 10px); margin-bottom: 10px"
            @click="showInput"
          >
            + 新 增
          </el-button>
        </template>
      </vuedraggable>
    </div>
  </el-dialog>
</template>

<style scoped lang="scss">
// 图层信息编辑弹窗标题
.group-tag-container {
  display: flex;
  justify-content: flex-start;
  flex-wrap: wrap;
  align-items: center;
  margin-right: -10px;

  > div {
    display: flex;
    justify-content: flex-start;
    flex-wrap: wrap;
    align-items: center;
    width: 100%;

    > div {
      > span {
        width: 100%;
        justify-content: flex-start;
      }
    }
  }

  &::v-deep {
    .el-tag__content {
      display: flex;
      align-items: center;
    }

    .el-tag__close {
      margin-left: auto;
    }
  }
}
</style>
