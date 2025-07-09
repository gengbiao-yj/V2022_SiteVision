<!-- 编辑图层信息字段 -->
<script setup lang="ts">
import {
  dataTypeByTypeID,
  getCustDistList,
  getLayerAttributeInfo,
  saveLayerAttributeInfo
} from '@/apis/user';
import SvTableBox from '@comps/PublicGlobal/SvTableBox.vue';
import { ElMessage } from 'element-plus';
import { getDictLabel } from '@/utils';
import { basicStore } from '@/pinia';
import Sortable from 'sortablejs';

const props = defineProps({
  modelValue: {
    type: Boolean,
    required: true
  },
  layerId: {
    type: Number,
    required: true
  },
  dataCode: {
    type: String
  }
});
const emit = defineEmits(['update:modelValue']);
const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val)
});
const curLayerId = computed(() => props.layerId);
const curDataCode = computed(() => props.dataCode);
watch(
  () => visible.value,
  val => {
    if (val) {
      searchTable().then(() => {
        const wrapper = tableRef.value.$el.querySelector(
          '.el-table__body-wrapper tbody'
        );

        Sortable.create(wrapper, {
          animation: 150,
          ghostClass: 'ghost-row', // 拖拽时的样式
          handle: '.drag-handle', // 指定拖动手柄
          onEnd({ oldIndex, newIndex }) {
            const currRow = fieldList.value.splice(oldIndex!, 1)[0];
            fieldList.value.splice(newIndex!, 0, currRow);
            fieldList.value.forEach((e: any, i: number) => {
              e.sortNo = i + 1;
            });
          }
        });
      });
      dataTypeByTypeID({
        typeID: 449
      }).then(res => {
        const { code, data } = res;
        if (code === 200) {
          colTypeList.value = data;
        }
      });
      getCustDistList({
        cusNo: userInfo.cusNo || ''
      }).then(res => {
        const { code, data } = res;
        if (res.code === 200) {
          dictionaryList.value = data;
        }
      });
    }
  }
);

const tableRef = ref();
const userInfo = basicStore.getUserInfo();
const layerInfo = ref<any>({});
const fieldList = ref<any[]>([]); // 字段列表
const groupName = ref<string>(''); // 群组名称
const layerName = ref<string>(''); // 图层名称
const colTypeList = ref<DictionaryItem[]>([]);
const dictionaryList = ref<Dictionary[]>([]);

// 获取图层信息、图层内容字段配置数据
const searchTable = async () => {
  const { code, data } = await getLayerAttributeInfo({
    layerId: curLayerId.value,
    dataCode: curDataCode.value
  });
  if (code === 200) {
    layerInfo.value = data;
    fieldList.value = layerInfo.value.fieldList;
    groupName.value = layerInfo.value.groupName;
    layerName.value = layerInfo.value.layerName;
  }
};

// 删除单行图层字段配置
const handleDelete = (row: any, index: number) => {
  ElMessageBox.confirm('确定删除该条数据吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    fieldList.value.splice(index, 1);
    const initField = fieldList.value.filter(item => item.isCanEdit === 0);
    fieldList.value.forEach((item, index) => {
      item.sortNo = index + 1;
      if (item.isCanEdit === 1) {
        item.joinColName = 'Def' + (index - initField.length + 1);
      }
    });
  });
};

// 增加单行图层字段配置
const handleAdd = () => {
  const initField = fieldList.value.filter(item => item.isCanEdit === 0);
  fieldList.value.push({
    id: null,
    dataCode: null,
    attributeName: '',
    colType: '',
    sourceCode: null,
    joinTableName: '',
    joinColName: 'Def' + (fieldList.value.length - initField.length + 1), // def1 - def80 自定义字段，初始有6个默认字段(isCanEdit 0)
    sortNo: fieldList.value.length + 1,
    isCanEdit: 1,
    isReadOnly: 0
  });
};

// 保存群组列表数据
const handleSave = () => {
  saveLayerAttributeInfo(layerInfo.value).then(res => {
    if (res.code === 200) {
      ElMessage.success('保存成功');
      visible.value = false;
    } else {
      ElMessage.error('保存失败');
    }
  });
};
</script>
<script lang="ts">
export default {
  name: 'EditLayerFields'
};
</script>

<template>
  <!-- 编辑、新建图层 -->
  <el-dialog v-model="visible" width="800px" fullscreen :show-close="false">
    <template #header>
      <div class="dialog-header">
        <span>图层详细属性</span>
        <el-button
          size="small"
          style="margin-left: auto"
          @click="visible = false"
          >关闭</el-button
        >
        <el-button
          v-if="layerInfo.isSystemData === 0"
          v-log-operation="{
            type: '编辑图层属性字段',
            pageCode: 'EnterpriseSettings',
            pageName: '图层工坊',
            objectId: () => layerInfo.id
          }"
          size="small"
          type="primary"
          @click="handleSave"
          >确认</el-button
        >
      </div>
    </template>
    <sv-table-box>
      <template #btnsBox>
        <div>
          <span class="mg-r-5">群组名称：</span>
          <span>{{ groupName }}</span>
          <span class="mg-l-40 mg-r-5">图层名称：</span>
          <span>{{ layerName }}</span>
        </div>
      </template>
      <template #toolsBox>
        <!-- 刷新 -->
        <el-tooltip
          effect="dark"
          :content="$t(`tooltip.refresh`)"
          placement="top-start"
        >
          <Refresh class="svg-18" @click="searchTable" />
        </el-tooltip>
      </template>
      <template #table>
        <el-table
          ref="tableRef"
          :data="fieldList"
          row-key="id"
          height="calc(100vh - 220px)"
          header-cell-class-name="table-header-cell"
          cell-class-name="table-cell"
        >
          <el-table-column label="排序" width="60">
            <template #default>
              <el-icon class="drag-handle" size="16"><Rank /></el-icon>
            </template>
          </el-table-column>
          <el-table-column
            label="序号"
            type="index"
            width="60"
            align="center"
          />
          <el-table-column label="属性名称" align="left" header-align="center">
            <template #default="{ row }">
              <el-input
                v-if="row.isCanEdit === 1 && layerInfo.isSystemData !== 1"
                v-model="row.attributeName"
              />
              <span v-else>{{ row.attributeName }}</span>
            </template>
          </el-table-column>
          <el-table-column label="数据类型" align="left" header-align="center">
            <template #default="{ row }">
              <el-select
                v-if="row.isCanEdit === 1 && layerInfo.isSystemData !== 1"
                v-model="row.colType"
                style="width: 100%"
              >
                <el-option
                  v-for="item in colTypeList"
                  :key="item.dictCode"
                  :label="item.typeName"
                  :value="item.dictCode"
                />
              </el-select>
              <span v-else>{{
                getDictLabel(colTypeList, row.colType, 'dictCode', 'typeName')
              }}</span>
            </template>
          </el-table-column>
          <el-table-column label="数据字典" align="left" header-align="center">
            <template #default="{ row }">
              <el-select
                v-if="
                  row.isCanEdit === 1 &&
                  row.colType === '449003' &&
                  layerInfo.isSystemData !== 1
                "
                v-model="row.sourceCode"
                style="width: 100%"
              >
                <el-option
                  v-for="item in dictionaryList"
                  :key="item.code"
                  :label="item.name"
                  :value="item.code"
                />
              </el-select>
              <span
                v-else-if="
                  row.isCanEdit === 0 &&
                  row.colType === '449003' &&
                  layerInfo.isSystemData !== 1
                "
                >{{
                  getDictLabel(dictionaryList, row.sourceCode, 'code', 'name')
                }}</span
              >
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="是否只读" align="center">
            <template #default="{ row }">
              <el-radio-group
                v-model="row.isReadOnly"
                :disabled="row.isCanEdit === 0 || layerInfo.isSystemData === 1"
              >
                <el-radio :label="1">是</el-radio>
                <el-radio :label="0">否</el-radio>
              </el-radio-group>
            </template>
          </el-table-column>
          <el-table-column label="是否必填" align="center">
            <template #default="{ row }">
              <el-radio-group
                v-model="row.isRequired"
                :disabled="row.isCanEdit === 0 || layerInfo.isSystemData === 1"
              >
                <el-radio :label="1">是</el-radio>
                <el-radio :label="0">否</el-radio>
              </el-radio-group>
            </template>
          </el-table-column>
          <el-table-column label="是否显示" align="center">
            <template #default="{ row }">
              <el-radio-group
                v-model="row.isShow"
                :disabled="row.isCanEdit === 0 || layerInfo.isSystemData === 1"
              >
                <el-radio :label="1">是</el-radio>
                <el-radio :label="0">否</el-radio>
              </el-radio-group>
            </template>
          </el-table-column>
          <!--          <el-table-column label="存储位置" align="center">-->
          <!--            <template #default="{ row }">-->
          <!--              <span>{{ row.joinColName }}</span>-->
          <!--            </template>-->
          <!--          </el-table-column>-->
          <el-table-column
            v-if="layerInfo.isSystemData !== 1"
            label="操作"
            width="120px"
            align="left"
          >
            <template #default="{ row, $index }">
              <el-button
                v-show="row.isCanEdit === 1"
                v-btnAuth="['Dictionary', 'Delete']"
                type="danger"
                size="small"
                icon="Delete"
                @click="handleDelete(row, $index)"
              >
              </el-button>
              <el-button
                v-show="fieldList.length === $index + 1"
                v-btnAuth="['Dictionary', 'Delete']"
                type="primary"
                size="small"
                icon="Plus"
                @click="handleAdd(row, $index)"
              >
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </sv-table-box>
  </el-dialog>
</template>

<style scoped lang="scss">
// 图层信息编辑弹窗标题
.drag-handle {
  cursor: move;
  font-size: 16px;
  font-weight: 600;
}
</style>
