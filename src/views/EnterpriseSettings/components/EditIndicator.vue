<!-- 编辑、新增指标项目 -->
<script setup lang="ts">
import {
  dataTypeByTypeID,
  getIndicatorTreeList,
  saveConfigIndicatorInfo
} from '@/apis/user';
import { ElMessage } from 'element-plus';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  show: {
    type: Boolean,
    required: true
  },
  data: {
    type: Object,
    required: true
  },
  businessData: {
    type: String,
    default: ''
  }
});

const emits = defineEmits(['update:show', 'confirm']);

const { t: $t } = useI18n();
const indicatorTreeList = ref<Array<Dictionary>>([]); //
const businessDataList = ref<Array<Dictionary>>([]); //
const step = ref(1);
const _show = computed({
  get() {
    return props.show;
  },
  set(val) {
    emits('update:show', val);
  }
});
const _data = ref<any>({});

const totalWeight = computed(() => {
  return _data.value.weightList.reduce(
    (a: any, b: any) => a + parseInt(b.weight),
    0
  );
});

watch(
  () => props.businessData,
  (val: string) => {
    _data.value.businessData = val;
  }
);
const _businessData = computed(() => !!props.businessData);

watch(
  () => props.data,
  val => {
    step.value = 1;
    const codeList = val.codeList;
    if (Array.isArray(codeList) && codeList.length > 0) {
      indicatorTreeList.value.forEach((e: any) => {
        e.checkedList = e.childList
          .filter((a: any) => codeList.some((b: any) => b === a.code))
          .map((c: any) => c.code);
        e.checkAll = e.childList.length === e.checkedList.length;
        e.indeterminate =
          e.checkedList.length > 0 &&
          e.childList.length !== e.checkedList.length;
      });
    } else {
      indicatorTreeList.value.forEach((e: any) => {
        e.checkAll = false;
        e.indeterminate = false;
        e.checkedList = [];
      });
    }
    _data.value = val;

    const _weightList = _data.value.weightList;
    ((Array.isArray(_weightList) && !_weightList.length) || !_weightList) &&
      handleInitWeight();
  }
);

getIndicatorTreeList().then(e => {
  if (e.code === 200) {
    indicatorTreeList.value = e.data;
    indicatorTreeList.value.forEach((e: any) => {
      e.name = e.typeName;
      e.code = e.dictCode;
      e.checkAll = false;
      e.indeterminate = false;
      e.checkedList = [];
    });
  }
});

dataTypeByTypeID({
  typeID: '461' //
}).then(res => {
  if (res.code === 200) {
    businessDataList.value = res.data;
  }
});

// 处理配置项全选
const handleCheckAll = (item: any) => {
  item.indeterminate = false;
  if (item.checkAll) {
    item.checkedList = item.childList.map((e: any) => e.code);
  } else {
    item.checkedList = [];
  }
  handleInitWeight();
};

// 处理配置项单选
const handleCheckChange = (item: any) => {
  item.checkAll = item.childList.length === item.checkedList.length;
  item.indeterminate =
    item.checkedList.length > 0 &&
    item.childList.length !== item.checkedList.length;
  handleInitWeight();
};

const handleInitWeight = () => {
  const _codeList: any[] = [];
  indicatorTreeList.value.forEach((e: any) => {
    const arr = e.checkedList.map((a: string) => {
      const item = e.childList.find(e => e.code === a);
      return {
        code: a,
        name: item.name
      };
    });
    _codeList.push(...arr);
  });
  if (_codeList.length) {
    _data.value.weightList = _codeList.map((e: string) => ({
      code: e.code,
      name: e.name,
      weight: parseInt(String(100 / _codeList.length))
    }));
    _data.value.weightList[_codeList.length - 1].weight =
      100 -
      _data.value.weightList
        .slice(0, _codeList.length - 1)
        .reduce((a: any, b: any) => a + b.weight, 0);
  }
};

const handleConfirmEdit = () => {
  _data.value.codeList = [];
  indicatorTreeList.value.forEach((e: any) => {
    _data.value.codeList.push(...e.checkedList);
  });
  _data.value.indicatorCode = _data.value.codeList.join(',');
  _data.value.totalWeight = totalWeight.value;
  saveConfigIndicatorInfo(_data.value).then(res => {
    if (res.code === 200) {
      _show.value = false;
      emits('confirm', res.data);
      ElMessage({
        type: 'success',
        message: $t('others.operationSuccess')
      });
    }
  });
};
</script>
<script lang="ts">
export default {
  name: 'EditIndicator'
};
</script>
<template>
  <el-dialog
    v-model="_show"
    append-to-body
    draggable
    width="650px"
    :show-close="false"
  >
    <template #header>
      <div class="dialog-header">
        <span>配置指标评估项</span>
        <el-button
          size="small"
          style="margin-left: auto"
          @click="_show = false"
        >
          {{ $t(`others.cancel`) }}
        </el-button>
        <el-button
          type="primary"
          size="small"
          :disabled="step !== 3"
          @click="handleConfirmEdit"
        >
          {{ $t(`others.ok`) }}
        </el-button>
      </div>
    </template>
    <template #footer>
      <div style="display: flex; justify-content: center">
        <el-button
          v-show="[2, 3].some(e => e === step)"
          type="primary"
          size="small"
          @click="step = step - 1"
        >
          上一步
        </el-button>
        <el-button
          v-show="[1, 2].some(e => e === step)"
          type="primary"
          size="small"
          @click="step = step + 1"
        >
          下一步
        </el-button>
      </div>
    </template>
    <!-- 编辑表单 -->
    <el-form
      ref="editFormRef"
      :model="_data"
      label-width="100px"
      label-position="left"
      style="height: 320px"
    >
      <div v-show="step === 1">
        <h3 class="sub-title">基础信息</h3>
        <el-form-item label="指标名称">
          <el-input v-model="_data.name" placeholder=" " />
        </el-form-item>
        <el-form-item label="商圈数据">
          <el-select
            v-model="_data.businessData"
            style="width: 100%"
            clearable
            :disabled="_businessData"
          >
            <el-option
              v-for="(e, i) in businessDataList"
              :key="i"
              :label="e.typeName"
              :value="e.dictCode"
            /> </el-select
        ></el-form-item>
      </div>
      <div v-show="step === 2">
        <h3 class="sub-title">项目配置</h3>
        <el-tabs
          tab-position="left"
          style="height: 100%; overflow-y: auto; padding-top: 10px"
        >
          <el-tab-pane
            v-for="(item, i) in indicatorTreeList"
            :key="i"
            :label="item.name"
          >
            <el-checkbox
              v-model="item.checkAll"
              :indeterminate="item.indeterminate"
              @change="handleCheckAll(item)"
            >
              全选
            </el-checkbox>
            <el-checkbox-group
              v-model="item.checkedList"
              @change="handleCheckChange(item)"
            >
              <el-checkbox
                v-for="child in item.childList"
                :key="child.code"
                :label="child.code"
              >
                {{ child.name }}
              </el-checkbox>
            </el-checkbox-group>
          </el-tab-pane>
        </el-tabs>
      </div>
      <div v-show="step === 3">
        <h3 class="sub-title">
          <span>权重配置</span>
          <span>总权重：{{ totalWeight }}</span>
        </h3>
        <el-row style="height: 300px; overflow-y: auto; padding-top: 10px">
          <el-col
            v-for="(item, i) in _data.weightList"
            :key="i"
            class="mg-b-10"
            :span="12"
            style="padding: 0 5px"
          >
            <div>{{ item.name }}</div>
            <div class="mg-t-5" style="display: flex; align-items: center">
              <el-slider
                v-model="item.weight"
                size="small"
                :min="1"
                :max="100"
                style="width: calc(100% - 60px)"
              />
              <el-input
                v-model="item.weight"
                size="small"
                type="number"
                style="width: 50px"
                placeholder=" "
              />
            </div>
          </el-col>
        </el-row>
      </div>
    </el-form>
  </el-dialog>
</template>

<style scoped lang="scss">
::v-deep {
  .el-slider {
    border: 1px solid #dcdfe6;
    padding: 0 10px;
    border-radius: 3px;
  }

  .el-slider__button {
    width: 15px !important;
    height: 15px !important;
  }

  .el-slider__marks {
    > div:nth-child(1) {
      left: 5% !important;
    }

    > div:nth-child(2) {
      left: 95% !important;
    }
  }
}

.sub-title {
  @include flex(row, space-between, center);
  font-weight: 600;
  margin-bottom: 10px;
  font-size: 13px;
  color: #000;
  margin-top: -10px;
}
</style>
