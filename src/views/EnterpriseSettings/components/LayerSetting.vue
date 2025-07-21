<!-- 图层设置 -->
<script setup lang="ts">
import {
  dataTypeByTypeID,
  delLayersInfo,
  getGroupList,
  getLayersList,
  getSystemLayerData,
  saveLayersBasicInfo,
  setGroupLayerSort
} from '@/apis/user';
import { basicStore } from '@/pinia';
import type { FormInstance, UploadProps } from 'element-plus';
import { ElMessage, ElMessageBox } from 'element-plus';
import { BASE_URL, urlKey } from '@/plugin/Axios/config';
import AddGroup from '@/views/EnterpriseSettings/components/AddGroup.vue';
import EditLayerFields from '@/views/EnterpriseSettings/components/EditLayerFields.vue';
import * as vuedraggable from 'vuedraggable';
import layerInfoInitKeyValue from './LayerInfoInitKeyValue.json';
import { logOperation } from '@/utils';

const baseURL = BASE_URL.get(process.env.NODE_ENV as urlKey);
const baseURLArr = baseURL?.split('.cn/') as string[];
const fileUrl = `${baseURLArr[0]}.cn/`;
const layerSetRootRef = ref<HTMLElement>();
const userInfo = basicStore.getUserInfo();
const layerType = ref<10 | 20 | 30 | ''>(''); // 图层类型切换
const dataType = ref<10 | 20 | ''>(''); // 数据类型切换
const layerGroup = ref<any[]>([]); // 图层列表-卡片用
const layerGroupTable = ref<any[]>([]); // 图层列表-table用
const linkPolygonLayer = ref<any[]>([]); // 关联面图层
const layerDisplayContainerH = ref<number>(500); // 图层列表容器高度
const editDialog = ref<boolean>(false); // 编辑图层信息弹窗
const addGroupVisible = ref<boolean>(false); // 编辑群组弹窗
const editLayerFieldsVisible = ref<boolean>(false); // 编辑图层字段弹窗
const editLayerFieldsId = ref<number>(0); // 编辑图层字段的图层 ID
const editLayerFieldsDataCode = ref<string | undefined>(''); // 编辑图层字段的内置已有数据 code
const dialogTitle = ref<string>(''); // 编辑图层信息弹窗标题（新增 | 编辑）
const layerInfo = ref<any>({}); // 编辑图层信息弹窗数据
const sysDataOption = ref<SysDataOption[]>([]); // 系统内置数据下拉项
const groupListOption = ref<any>([]); // 群组下拉项
const layerEditRule = reactive<any>({}); // 编辑图层信息表单验证规则
const layerInfoForm = ref<FormInstance>(); // 编辑图层信息表单 ref
const fillColorList = ref<DictionaryItem[]>([]); // 填充颜色
const borderColorList = ref<DictionaryItem[]>([]); // 填充颜色
const weightTypeList = ref<DictionaryItem[]>([]); // 填充颜色
const dragOptions = reactive({
  animation: 600,
  group: {
    name: 'description',
    pull: 'clone',
    put: true
  },
  sort: true
});
const showModel = ref<boolean>(false); // 图层展示模式，false: 卡片；true: 列表
// 遍历生成编辑图层信息表单验证规则
const layerEditRuleProps = [
  'icon',
  'groupId',
  'layerName',
  'dataCode',
  'isSystemData',
  'layerType',
  'borderLine',
  'borderThickness',
  'fillColor',
  'borderColor',
  'weightType'
];
layerEditRuleProps.forEach(e => {
  layerEditRule[e] = [
    {
      required: true,
      message: '请填选内容！',
      trigger: 'blur'
    }
  ];
});

const _layerGroupTable = computed(() => {
  if (dataType.value === 10) {
    return layerGroupTable.value
      .map((e: any) => {
        const _layerList = e.layerList.filter(
          (a: any) => a.isSystemLayer !== 1
        );
        _layerList.forEach((layer: any, i: number) => {
          layer.groupName = e.groupName;
          if (i === 0) {
            layer.rowspan = _layerList.length;
            layer.colspan = 1;
          } else {
            layer.rowspan = 0;
            layer.colspan = 0;
          }
        });
        return _layerList;
      })
      .flat();
  } else if (dataType.value === 20) {
    return layerGroupTable.value
      .map((e: any) => {
        const _layerList = e.layerList.filter(
          (a: any) => a.isSystemLayer === 1
        );
        _layerList.forEach((layer: any, i: number) => {
          layer.groupName = e.groupName;
          if (i === 0) {
            layer.rowspan = _layerList.length;
            layer.colspan = 1;
          } else {
            layer.rowspan = 0;
            layer.colspan = 0;
          }
        });
        return _layerList;
      })
      .flat();
  } else {
    return layerGroupTable.value
      .map((e: any) => {
        e.layerList.forEach((layer: any, i: number) => {
          layer.groupName = e.groupName;
          if (i === 0) {
            layer.rowspan = e.layerList.length;
            layer.colspan = 1;
          } else {
            layer.rowspan = 0;
            layer.colspan = 0;
          }
        });
        return e.layerList;
      })
      .flat();
  }
});

const _layerGroup = computed(() => {
  if (dataType.value === 10) {
    return layerGroup.value.map((e: any) => {
      const _layerList = e.layerList.filter((a: any) => a.isSystemLayer !== 1);
      return { ...e, layerList: _layerList };
    });
  } else if (dataType.value === 20) {
    return layerGroup.value.map((e: any) => {
      const _layerList = e.layerList.filter((a: any) => a.isSystemLayer === 1);
      return { ...e, layerList: _layerList };
    });
  } else {
    return layerGroup.value;
  }
});

// 根据图层类型获取图层列表
const handleGetLayerList = async () => {
  const { code, data } = await getLayersList({
    layerType: layerType.value,
    cusNo: userInfo.cusNo
  });
  if (code === 200) {
    layerGroup.value = data.filter(
      (e: any) => Array.isArray(e.layerList) && e.layerList.length > 0
    );
    layerGroup.value = JSON.parse(JSON.stringify(layerGroup.value));
    layerGroupTable.value = JSON.parse(JSON.stringify(data));
    if (!layerType.value) {
      linkPolygonLayer.value = [];
      data.map((group: any) => {
        group.layerList.forEach((layer: any) => {
          if (layer.layerType === 30 && layer.isSystemLayer === 0) {
            linkPolygonLayer.value.push({
              id: layer.id,
              name: `【${group.groupName}】- ${layer.layerName}`
            });
          }
        });
      });
    }
  }
};
handleGetLayerList().then(() => {
  dataTypeByTypeID({
    typeID: '452,453,460'
  }).then(res => {
    if (res.code === 200) {
      fillColorList.value = res.data['452'];
      borderColorList.value = res.data['453'];
      weightTypeList.value = res.data['460'];
    }
  });
});

const handleLayerGroupTableSpan = ({ row, column, rowIndex, columnIndex }) => {
  if (columnIndex === 1) {
    return [row.rowspan, row.colspan];
  } else {
    return [1, 1];
  }
};

/*
 * 新建图层
 * @param type 0：新建，1：编辑
 */
const handleEditLayer = (type: 0 | 1, item: any) => {
  dialogTitle.value = type === 0 ? '新建图层' : '编辑图层';
  if (type === 0) {
    const initProps = JSON.parse(JSON.stringify(layerInfoInitKeyValue));
    layerInfo.value = {};
    layerInfo.value.cusNo = userInfo.cusNo;
    layerInfo.value.id = 0;
    layerInfo.value.groupId = item.id;
    layerInfo.value.layerType = layerType.value;
    layerInfo.value.isSystemData = 0;
    layerInfo.value.icon = 'staticfile/icon/1751868085292.png';
    layerInfo.value.isConfigAttribute = 1;
    layerInfo.value.weight = 1;
    layerInfo.value.heatmapCircleMinzoom = 14;
    layerInfo.value.intensity = initProps.intensity;
    layerInfo.value.color = initProps.color;
    layerInfo.value.heatmapCircleColor = initProps.heatmapCircleColor;
    layerInfo.value.radius = initProps.radius;
    layerInfo.value.heatmapCircleRadius = initProps.heatmapCircleRadius;
    layerInfo.value.opacity = initProps.opacity;
    layerInfo.value.associationList = initProps.associationList; // 关联图层设置列表
  }
  if (type === 1) {
    const _item: any = JSON.parse(JSON.stringify(item));
    if (_item.isSystemLayer === 1) {
      _item.isSystemData = 1;
    }
    const initProps = JSON.parse(JSON.stringify(layerInfoInitKeyValue));
    !Array.isArray(_item.associationList) &&
      (_item.associationList = initProps.associationList);
    if (_item.layerType === 40) {
      // 处理热图权重
      const _weight = JSON.parse(_item.weight);
      if (Array.isArray(_weight) && _weight.length > 0) {
        _item.weight = _weight[5];
      }
      // 处理热图强度
      const _intensity = JSON.parse(_item.intensity);
      if (Array.isArray(_intensity) && _intensity.length > 0) {
        const arr = _intensity.splice(3);
        const arr2D = [];
        // 一位数组元素两两集合生成二维数组
        for (let i = 0; i < arr.length; i += 2) {
          arr2D.push([arr[i], arr[i + 1]]);
        }
        _item.intensity = arr2D.map(item => {
          return {
            zoom: item[0],
            intensity: item[1]
          };
        });
      }
      // 处理热图颜色
      const _color = JSON.parse(_item.color);
      if (Array.isArray(_color) && _color.length > 0) {
        const arr = _color.splice(3);
        const arr2D = [];
        // 一位数组元素两两集合生成二维数组
        for (let i = 0; i < arr.length; i += 2) {
          arr2D.push([arr[i], arr[i + 1]]);
        }
        _item.color = arr2D.map(item => {
          return {
            density: item[0],
            color: item[1]
          };
        });
      }
      // 处理热图数据点（点圆）颜色
      const _heatmapCircleColor = _item.heatmapCircleColor
        ? JSON.parse(_item.heatmapCircleColor)
        : [];
      if (
        Array.isArray(_heatmapCircleColor) &&
        _heatmapCircleColor.length > 0
      ) {
        const arr = _heatmapCircleColor.splice(3);
        const arr2D = [];
        // 一位数组元素两两集合生成二维数组
        for (let i = 0; i < arr.length; i += 2) {
          arr2D.push([arr[i], arr[i + 1]]);
        }
        _item.heatmapCircleColor = arr2D.map(item => {
          return {
            value: item[0],
            color: item[1]
          };
        });
      }
      // 处理热图半径
      const _radius = JSON.parse(_item.radius);
      if (Array.isArray(_radius) && _radius.length > 0) {
        const arr = _radius.splice(3);
        const arr2D = [];
        // 一位数组元素两两集合生成二维数组
        for (let i = 0; i < arr.length; i += 2) {
          arr2D.push([arr[i], arr[i + 1]]);
        }
        _item.radius = arr2D.map(item => {
          return {
            zoom: item[0],
            radius: item[1]
          };
        });
      }
      // 处理热力点半径
      const _heatmapCircleRadius = _item.heatmapCircleRadius
        ? JSON.parse(_item.heatmapCircleRadius)
        : [];

      if (
        Array.isArray(_heatmapCircleRadius) &&
        _heatmapCircleRadius.length > 0
      ) {
        const arr = _heatmapCircleRadius.splice(3);
        const arr2D = [];
        // 一位数组元素两两集合生成二维数组
        for (let i = 0; i < arr.length; i += 2) {
          arr2D.push([arr[i], ...arr[i + 1].splice(3)]);
        }
        _item.heatmapCircleRadius = arr2D.map(item => {
          return {
            zoom: item[0],
            minValue: item[1],
            minRadius: item[2],
            maxValue: item[3],
            maxRadius: item[4]
          };
        });
      }
      // 处理热图透明度
      const _opacity = JSON.parse(_item.opacity);
      if (Array.isArray(_opacity) && _opacity.length > 0) {
        const arr = _opacity.splice(3);
        const arr2D = [];
        // 一位数组元素两两集合生成二维数组
        for (let i = 0; i < arr.length; i += 2) {
          arr2D.push([arr[i], arr[i + 1]]);
        }
        _item.opacity = arr2D.map(item => {
          return {
            zoom: item[0],
            opacity: item[1]
          };
        });
      }
      _item.heatmapCircleMinzoom = parseInt(_item.heatmapCircleMinzoom || '14');
    } else {
      _item.weight = 1;
      _item.intensity = initProps.intensity;
      _item.color = initProps.color;
      _item.heatmapCircleColor = initProps.heatmapCircleColor;
      _item.radius = initProps.radius;
      _item.heatmapCircleRadius = initProps.heatmapCircleRadius;
      _item.opacity = initProps.opacity;
    }
    layerInfo.value = _item;
  }
  // 判断对象是否包含某个属性
  if (!Object.prototype.hasOwnProperty.call(layerInfo.value, 'zoomLevel')) {
    const min = layerInfo.value.zoomLevelMin || 3;
    const max = layerInfo.value.zoomLevelMax || 18;
    layerInfo.value.zoomLevel = [min, max];
  }
  handleGetGroupList();
  handleGetSystemLayerData(layerType.value);
  console.log(layerInfo.value);
  editDialog.value = true;
  layerInfoForm.value?.clearValidate();
};

// 获取群组下拉项
const handleGetGroupList = async () => {
  getGroupList({
    cusNo: userInfo.cusNo
  }).then(res => {
    const { code, data } = res;
    code === 200 && (groupListOption.value = data);
  });
};

// 获取系统内置数据下拉项
const handleGetSystemLayerData = (layerType: 10 | 20 | 30) => {
  getSystemLayerData({
    layerType: layerType
  }).then(res => {
    const { code, data } = res;
    code === 200 && (sysDataOption.value = data);
  });
};

// 图层信息编辑- 类型改变时获取系统内置数据下拉项
const handleLayerInfoTypeChange = (type: 10 | 20 | 30) => {
  handleGetSystemLayerData(type);
};

// 图层图标上传前约束
const beforeAvatarUpload: UploadProps['beforeUpload'] = rawFile => {
  // if (rawFile.type !== 'image/jpeg') {
  //   ElMessage.error('Avatar picture must be JPG format!');
  //   return false;
  // } else
  if (rawFile.size / 1024 / 1024 > 2) {
    ElMessage.error('图标大小不得超过2MB！');
    return false;
  }
  return true;
};

// 图标上传成功后处理
const handleAvatarSuccess: UploadProps['onSuccess'] = (res, uploadFile) => {
  if (res.code === 200) {
    layerInfo.value.icon = res.data;
  }
};

// 删除图层
const handleDeleteLayer = (id: number) => {
  ElMessageBox.confirm('确定要删除该图层吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    logOperation('删除图层', 'EnterpriseSettings', '图层工坊', id);

    delLayersInfo({
      layerId: id
    }).then(res => {
      if (res.code === 200) {
        ElMessage.success('删除成功！');
        handleGetLayerList();
      }
    });
  });
};

// 保存图层信息
const handleSaveLayerInfo = () => {
  layerInfoForm.value?.validate(async valid => {
    if (valid) {
      const zoomLevel = layerInfo.value.zoomLevel;
      layerInfo.value.zoomLevelMin = zoomLevel[0];
      layerInfo.value.zoomLevelMax = zoomLevel[1];
      const _data = { ...layerInfo.value };

      if (_data.layerType === 40) {
        // 处理热图权重
        _data.weight = `["interpolate",["linear"],["get","weight"],0,0,${
          _data.weight || 1
        },1]`;
        // 处理热图强度
        const _intensity = [];
        for (let i = 0; i < _data.intensity.length; i++) {
          _intensity.push(_data.intensity[i].zoom);
          _intensity.push(_data.intensity[i].intensity);
        }
        _data.intensity = `["interpolate",["linear"],["zoom"],${_intensity.join(
          ','
        )}]`;
        // 处理热图颜色
        const _color = [];
        for (let i = 0; i < _data.color.length; i++) {
          _color.push(_data.color[i].density);
          _color.push(_data.color[i].color);
        }
        _data.color = JSON.stringify([
          'interpolate',
          ['linear'],
          ['heatmap-density'],
          ..._color
        ]);
        // 处理热图数据点（点圆）颜色
        const _heatmapCircleColor = [];
        for (let i = 0; i < _data.heatmapCircleColor.length; i++) {
          _heatmapCircleColor.push(
            parseFloat(_data.heatmapCircleColor[i].value)
          );
          _heatmapCircleColor.push(_data.heatmapCircleColor[i].color);
        }
        _data.heatmapCircleColor = JSON.stringify([
          'interpolate',
          ['linear'],
          ['get', 'weight'],
          ..._heatmapCircleColor
        ]);
        // 处理热图半径
        const _radius = [];
        for (let i = 0; i < _data.radius.length; i++) {
          _radius.push(_data.radius[i].zoom);
          _radius.push(_data.radius[i].radius);
        }
        _data.radius = `["interpolate",["linear"],["zoom"],${_radius.join(
          ','
        )}]`;
        // 处理热力点半径
        const _heatmapCircleRadius = [];
        for (let i = 0; i < _data.heatmapCircleRadius.length; i++) {
          const { zoom, minValue, minRadius, maxValue, maxRadius } =
            _data.heatmapCircleRadius[i];
          _heatmapCircleRadius.push(parseFloat(zoom));
          const row = [
            'interpolate',
            ['linear'],
            ['get', 'weight'],
            parseFloat(minValue),
            parseFloat(minRadius),
            parseFloat(maxValue),
            parseFloat(maxRadius)
          ];
          _heatmapCircleRadius.push(row);
        }
        _data.heatmapCircleRadius = JSON.stringify([
          'interpolate',
          ['linear'],
          ['zoom'],
          ..._heatmapCircleRadius
        ]);
        // 处理热图透明度
        const _opacity = [];
        for (let i = 0; i < _data.opacity.length; i++) {
          _opacity.push(_data.opacity[i].zoom);
          _opacity.push(_data.opacity[i].opacity);
        }
        _data.opacity = `["interpolate",["linear"],["zoom"],${_opacity.join(
          ','
        )}]`;
      } else {
        _data.weight = '';
        _data.intensity = '';
        _data.color = '';
        _data.radius = '';
        _data.heatmapCircleRadius = '';
        _data.heatmapCircleColor = '';
        _data.heatmapCircleMinzoom = '0';
        _data.opacity = '';
      }

      saveLayersBasicInfo(_data).then(res => {
        if (res.code === 200) {
          ElMessage.success('保存成功！');
          editDialog.value = false;
          handleGetLayerList();
        }
      });
    }
  });
};

// 改变群组图层顺序
const handleChangeSort = (list: any[]) => {
  list.forEach((e: any, i: number) => {
    e.sortNo = i + 1;
  });
  setGroupLayerSort(list).then(res => {
    if (res.code === 200) {
      // ElMessage.success('成功！');
    }
  });
};

// 编辑图层信息字段
const handleEditLayerFields = (e: any) => {
  editLayerFieldsId.value = e.id;
  editLayerFieldsDataCode.value = e.dataCode;
  editLayerFieldsVisible.value = true;
};
onMounted(() => {
  if (layerSetRootRef.value) {
    layerDisplayContainerH.value =
      layerSetRootRef.value.clientHeight - 52 - 49 - 37;
  }
});
</script>
<script lang="ts">
export default {
  name: 'LayerSetting'
};
</script>

<template>
  <div ref="layerSetRootRef" class="layer-set-container">
    <el-alert
      title="先通过【群组管理】功能增加群组，再为每个群组设置不同的图层类型"
      type="warning"
      show-icon
      :closable="false"
    />
    <el-row class="type-change-row">
      <el-button
        class="mg-t-5"
        plain
        icon="Plus"
        size="small"
        type="primary"
        @click="handleEditLayer(0, { id: '' })"
        >新增图层</el-button
      >
      <el-button
        class="mg-t-5 mg-l-25"
        plain
        icon="Coin"
        size="small"
        type="primary"
        @click="addGroupVisible = true"
        >群组管理</el-button
      >
      <div class="show-model">
        <svg
          class="icon svg-19"
          aria-hidden="true"
          @click="showModel = !showModel"
        >
          <use href="#waterfalls-h"></use>
        </svg>
        <svg
          class="icon svg-19"
          aria-hidden="true"
          @click="showModel = !showModel"
        >
          <use href="#list-view"></use>
        </svg>
        <div
          :style="{
            left: !showModel ? '4px' : '35px'
          }"
        ></div>
      </div>
    </el-row>
    <el-row class="type-change-row">
      <el-col :span="12">
        <label style="width: 120px; line-height: 32px">图层类型：</label>
        <el-radio-group v-model="layerType" @change="handleGetLayerList">
          <el-radio label="">全部</el-radio>
          <el-radio :label="10">点</el-radio>
          <el-radio :label="20">线</el-radio>
          <el-radio :label="30">面</el-radio>
          <el-radio :label="40">热力图</el-radio>
        </el-radio-group>
      </el-col>
      <el-col :span="12">
        <label style="width: 120px; line-height: 32px">数据类型：</label>
        <el-radio-group v-model="dataType">
          <el-radio label="">全部</el-radio>
          <el-radio :label="10">自有图层</el-radio>
          <el-radio :label="20">系统图层</el-radio>
        </el-radio-group>
      </el-col>
    </el-row>
    <el-divider style="margin: 10px 0 0" />
    <!-- 卡片列表 -->
    <div
      v-show="!showModel"
      class="layer-display-container"
      :style="{ height: layerDisplayContainerH + 'px' }"
    >
      <div v-for="(a, j) in _layerGroup" :key="j" class="layer-group-container">
        <h3>{{ a.groupName }}</h3>
        <vuedraggable
          v-bind="dragOptions"
          item-key="id"
          :list="a.layerList"
          :sort="true"
          @end="() => handleChangeSort(a.layerList)"
        >
          <template #item="{ element: e }">
            <el-card shadow="hover">
              <!-- 背景图 -->
              <el-image
                class="layer-setting-bg-image"
                :src="
                  require('../../../../public/resource/imgs/layerDisplay.png')
                "
              />
              <!-- 蒙层 -->
              <div class="masking-layer"></div>
              <!-- 图层名称 -->
              <div class="layer-type-name">{{ e.layerTypeName }}</div>
              <!-- 图层简要信息 -->
              <div
                v-show="e.systemDataName || e.isSystemDataName"
                class="layer-info"
              >
                <span v-if="e.isSystemData === 1">{{ e.systemDataName }}</span>
                <span v-else>{{ e.isSystemDataName }}</span>
              </div>
              <!-- 图层示意 -->
              <div class="layer-display">
                <el-image
                  v-if="e.layerType === 10"
                  :src="fileUrl + e.icon"
                  style="width: 50px"
                />
                <div
                  v-else-if="e.layerType === 30"
                  class="fill-layer"
                  :style="{
                    border: `${e.borderLine === 'line' ? 'solid' : 'dashed'} ${
                      e.borderThickness
                    }px ${e.borderColor}`,
                    backgroundColor: e.fillColor
                  }"
                ></div>
                <span>{{ e.layerName }}</span>
              </div>
              <!-- 操作菜单 -->
              <el-dropdown placement="bottom-start" class="layer-setting-menu">
                <el-icon size="20px" style="cursor: pointer"
                  ><MoreFilled
                /></el-icon>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item @click="handleEditLayer(1, e)"
                      ><el-icon><Edit /></el-icon>编辑图层信息</el-dropdown-item
                    >
                    <el-dropdown-item
                      v-if="e.isSystemData === 0"
                      @click="handleEditLayerFields(e)"
                      ><el-icon><SetUp /></el-icon
                      >编辑属性字段</el-dropdown-item
                    >
                    <el-dropdown-item
                      v-if="e.isSystemData !== 0"
                      @click="handleEditLayerFields(e)"
                      ><el-icon><View /></el-icon>查看属性字段</el-dropdown-item
                    >
                    <el-dropdown-item @click="handleDeleteLayer(e.id)"
                      ><el-icon><Delete /></el-icon>删除图层</el-dropdown-item
                    >
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </el-card>
          </template>
          <!-- 默认插槽内容 -->
          <template #footer>
            <!-- 图层新增 -->
            <el-card
              v-if="a.id"
              shadow="hover"
              style="cursor: pointer"
              @click="handleEditLayer(0, a)"
            >
              <el-icon class="add-icon" :size="45"><Plus /></el-icon>
            </el-card>
          </template>
        </vuedraggable>
      </div>
    </div>
    <!-- table -->
    <el-table
      v-if="showModel"
      :data="_layerGroupTable"
      border
      :height="layerDisplayContainerH"
      :span-method="handleLayerGroupTableSpan"
    >
      <el-table-column type="index" width="60px" label="序号" align="center" />
      <el-table-column
        label="群组名称"
        width="240px"
        show-overflow-tooltip
        prop="groupName"
      >
      </el-table-column>
      <el-table-column
        label="图层名称"
        width="240px"
        show-overflow-tooltip
        prop="layerName"
      >
      </el-table-column>
      <el-table-column
        label="图层类型"
        align="center"
        width="90px"
        show-overflow-tooltip
        prop="layerTypeName"
      >
      </el-table-column>
      <el-table-column label="简要信息" width="240px" show-overflow-tooltip>
        <template #default="{ row }">
          <div v-show="row.systemDataName || row.isSystemDataName">
            <span v-if="row.isSystemData === 1">{{ row.systemDataName }}</span>
            <span v-else>{{ row.isSystemDataName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="图层示意" width="90px" align="center">
        <template #default="{ row }">
          <div style="display: flex; justify-content: center">
            <el-image
              v-if="row.layerType === 10"
              :src="fileUrl + row.icon"
              style="width: 30px"
            />
            <div
              v-else-if="row.layerType === 30"
              class="fill-layer"
              style="width: 30px; height: 30px; border-radius: 50%"
              :style="{
                border: `${row.borderLine === 'line' ? 'solid' : 'dashed'} ${
                  row.borderThickness
                }px ${row.borderColor}`,
                backgroundColor: row.fillColor
              }"
            ></div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="auto">
        <template #default="{ row }">
          <div>
            <el-button
              size="small"
              plain
              type="warning"
              @click="handleEditLayer(1, row)"
              ><el-icon><Edit /></el-icon> 编辑图层信息</el-button
            >
            <el-button
              v-if="row.isSystemData === 0"
              size="small"
              plain
              type="warning"
              @click="handleEditLayerFields(row)"
              ><el-icon><SetUp /></el-icon> 编辑属性字段</el-button
            >
            <el-button
              v-if="row.isSystemData !== 0"
              size="small"
              plain
              type="success"
              @click="handleEditLayerFields(row)"
              ><el-icon><View /></el-icon> 查看属性字段</el-button
            >
            <el-button
              size="small"
              plain
              type="danger"
              @click="handleDeleteLayer(row.id)"
              ><el-icon><Delete /></el-icon> 删除图层</el-button
            >
          </div>
        </template>
      </el-table-column>
    </el-table>

    <!-- 编辑、新建图层 -->
    <el-dialog v-model="editDialog" width="680px" :show-close="false">
      <template #header>
        <div class="dialog-header">
          <span>{{ dialogTitle }}</span>
          <el-button
            size="small"
            style="margin-left: auto"
            @click="editDialog = false"
            >关闭</el-button
          >
          <el-button
            v-log-operation="{
              type: () => (layerInfo.id ? '编辑图层' : '新建图层'),
              pageCode: 'EnterpriseSettings',
              pageName: '图层工坊',
              objectId: () => layerInfo.id
            }"
            size="small"
            type="primary"
            @click="handleSaveLayerInfo"
            >确认</el-button
          >
        </div>
      </template>
      <el-scrollbar max-height="500px">
        <el-form
          ref="layerInfoForm"
          label-width="140px"
          label-position="left"
          :model="layerInfo"
          :rules="layerEditRule"
          size="small"
          style="width: 630px"
        >
          <el-form-item label="图层类型：" prop="layerType">
            <el-radio-group
              v-model="layerInfo.layerType"
              @change="handleLayerInfoTypeChange"
            >
              <el-radio :label="10" :disabled="layerInfo.isSystemData === 1"
                >点</el-radio
              >
              <el-radio :label="20" :disabled="layerInfo.isSystemData === 1"
                >线</el-radio
              >
              <el-radio :label="30" :disabled="layerInfo.isSystemData === 1"
                >面</el-radio
              >
              <el-radio :label="40" :disabled="layerInfo.isSystemData === 1"
                >热力图</el-radio
              >
            </el-radio-group>
          </el-form-item>
          <el-form-item label="系统内置数据：" prop="isSystemData">
            <el-radio-group v-model="layerInfo.isSystemData">
              <el-radio :label="1" :disabled="true">是</el-radio>
              <el-radio :label="0" :disabled="true">否</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="图层名称：" prop="layerName">
            <el-input v-model="layerInfo.layerName" />
          </el-form-item>
          <el-form-item label="所属群组：" prop="groupId">
            <el-select
              v-model="layerInfo.groupId"
              style="width: calc(100% - 90px)"
              v-show="layerInfo.isReport !== 1"
            >
              <el-option
                v-for="item in groupListOption"
                :key="item.id"
                :label="item.groupName"
                :value="item.id"
              />
            </el-select>
            <el-button
              v-show="layerInfo.isReport !== 1"
              style="width: 80px; margin-left: 10px"
              @click="addGroupVisible = true"
              >群组管理</el-button
            >
            <span v-show="layerInfo.isReport === 1">报告</span>
          </el-form-item>
          <el-form-item label="启用信息编辑弹窗：">
            <el-radio-group v-model="layerInfo.isConfigAttribute">
              <el-radio :label="1" :disabled="layerInfo.isSystemData === 1"
                >是</el-radio
              >
              <el-radio :label="0" :disabled="layerInfo.isSystemData === 1"
                >否</el-radio
              >
            </el-radio-group>
          </el-form-item>
          <!-- 热力图层属性 -->
          <template v-if="layerInfo.layerType === 40">
            <el-form-item label="热图数据源：" prop="weightType">
              <el-select
                v-model="layerInfo.weightType"
                :disabled="true"
                style="width: 100%"
              >
                <el-option
                  v-for="item in weightTypeList"
                  :key="item.dictCode"
                  :label="item.typeName"
                  :value="item.dictCode"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="热图权重：" prop="weight">
              <el-descriptions
                title=" "
                :column="2"
                size="small"
                border
                style="width: 100%"
              >
                <el-descriptions-item width="70px">
                  <template #label>
                    <div>最小热力值</div>
                  </template>
                  0
                </el-descriptions-item>
                <el-descriptions-item width="70px">
                  <template #label>
                    <div>对应权重</div>
                  </template>
                  0
                </el-descriptions-item>
                <el-descriptions-item width="70px">
                  <template #label>
                    <div>最大热力值</div>
                  </template>
                  <el-input
                    v-model="layerInfo.weight"
                    placeholder="有效值：大于等于1的数字"
                    type="number"
                    min="1"
                  />
                </el-descriptions-item>
                <el-descriptions-item width="70px">
                  <template #label>
                    <div>对应权重</div>
                  </template>
                  1
                </el-descriptions-item>
              </el-descriptions>
            </el-form-item>
            <el-form-item label="热图强度：" prop="intensity">
              <el-table
                :data="layerInfo.intensity"
                style="width: 100%"
                border
                size="small"
              >
                <el-table-column label="缩放级别">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.zoom"
                      placeholder="有效值：0-18"
                      type="number"
                      min="0"
                      max="18"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="强度">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.intensity"
                      type="number"
                      placeholder="有效值：大于等于0的数字"
                      min="0"
                    />
                  </template>
                </el-table-column>
                <el-table-column width="60" align="center">
                  <template #header>
                    <el-button
                      type="text"
                      size="small"
                      icon="Plus"
                      @click="
                        layerInfo.intensity.push({ zoom: 0, intensity: 0 })
                      "
                    />
                  </template>
                  <template #default="{ $index }">
                    <el-button
                      type="text"
                      size="small"
                      icon="Delete"
                      @click="layerInfo.intensity.splice($index, 1)"
                    />
                  </template>
                </el-table-column>
              </el-table>
            </el-form-item>
            <el-form-item label="热图颜色：" prop="color">
              <el-table
                :data="layerInfo.color"
                style="width: 100%"
                border
                size="small"
              >
                <el-table-column label="密度值">
                  <template #default="scope">
                    <el-input v-model="scope.row.density" type="number" />
                  </template>
                </el-table-column>
                <el-table-column label="颜色">
                  <template #default="scope">
                    <el-color-picker
                      v-model="scope.row.color"
                      color-format="rgb"
                      show-alpha
                      :predefine="borderColorList.map(e => e.typeName)"
                    />
                  </template>
                </el-table-column>
              </el-table>
            </el-form-item>
            <el-form-item label="热图半径：" prop="radius">
              <el-table
                :data="layerInfo.radius"
                style="width: 100%"
                border
                size="small"
              >
                <el-table-column label="缩放级别">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.zoom"
                      placeholder="有效值：0-18"
                      type="number"
                      min="0"
                      max="18"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="半径">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.radius"
                      type="number"
                      min="0"
                      placeholder="有效值：大于等于0的数字"
                    />
                  </template>
                </el-table-column>
                <el-table-column width="60" align="center">
                  <template #header>
                    <el-button
                      type="text"
                      size="small"
                      icon="Plus"
                      @click="layerInfo.radius.push({ zoom: 0, radius: 0 })"
                    />
                  </template>
                  <template #default="{ $index }">
                    <el-button
                      type="text"
                      size="small"
                      icon="Delete"
                      @click="layerInfo.radius.splice($index, 1)"
                    />
                  </template>
                </el-table-column>
              </el-table>
            </el-form-item>
            <el-form-item label="热图透明度：" prop="opacity">
              <el-table
                :data="layerInfo.opacity"
                style="width: 100%"
                border
                size="small"
              >
                <el-table-column label="缩放级别">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.zoom"
                      placeholder="有效值：0-18"
                      type="number"
                      min="0"
                      max="18"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="透明度">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.opacity"
                      type="number"
                      placeholder="有效值：0-1"
                      max="1"
                      min="0"
                    />
                  </template>
                </el-table-column>
                <el-table-column width="60" align="center">
                  <template #header>
                    <el-button
                      type="text"
                      size="small"
                      icon="Plus"
                      @click="layerInfo.opacity.push({ zoom: 0, opacity: 0 })"
                    />
                  </template>
                  <template #default="{ $index }">
                    <el-button
                      type="text"
                      size="small"
                      icon="Delete"
                      @click="layerInfo.opacity.splice($index, 1)"
                    />
                  </template>
                </el-table-column>
              </el-table>
            </el-form-item>
            <el-form-item label="热力点颜色：" prop="heatmapCircleColor">
              <el-table
                :data="layerInfo.heatmapCircleColor"
                style="width: 100%"
                border
                size="small"
              >
                <el-table-column label="热力值">
                  <template #default="scope">
                    <el-input v-model="scope.row.value" type="number" />
                  </template>
                </el-table-column>
                <el-table-column label="颜色">
                  <template #default="scope">
                    <el-color-picker
                      v-model="scope.row.color"
                      color-format="rgb"
                      show-alpha
                      :predefine="borderColorList.map(e => e.typeName)"
                    />
                  </template>
                </el-table-column>
                <el-table-column width="60" align="center">
                  <template #header>
                    <el-button
                      type="text"
                      size="small"
                      icon="Plus"
                      @click="
                        layerInfo.heatmapCircleColor.push({
                          value: 0,
                          color: ''
                        })
                      "
                    />
                  </template>
                  <template #default="{ $index }">
                    <el-button
                      type="text"
                      size="small"
                      icon="Delete"
                      @click="layerInfo.heatmapCircleColor.splice($index, 1)"
                    />
                  </template>
                </el-table-column>
              </el-table>
            </el-form-item>
            <el-form-item label="热力点半径：" prop="heatmapCircleRadius">
              <el-table
                :data="layerInfo.heatmapCircleRadius"
                style="width: 100%"
                border
                size="small"
              >
                <el-table-column label="缩放级别" width="80">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.zoom"
                      placeholder="有效值：0-18"
                      type="number"
                      min="0"
                      max="18"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="热力值min" width="80">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.minValue"
                      placeholder="有效值：大于等于0的数字"
                      type="number"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="半径min" width="80">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.minRadius"
                      type="number"
                      min="0"
                      placeholder="有效值：大于等于0的数字"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="热力值max" width="80">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.maxValue"
                      placeholder="有效值：大于等于0的数字"
                      type="number"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="半径max" width="80">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.maxRadius"
                      type="number"
                      min="0"
                      placeholder="有效值：大于等于0的数字"
                    />
                  </template>
                </el-table-column>
                <el-table-column width="60" align="center">
                  <template #header>
                    <el-button
                      type="text"
                      size="small"
                      icon="Plus"
                      @click="
                        layerInfo.heatmapCircleRadius.push({
                          zoom: 0,
                          minValue: 0,
                          minRadius: 0,
                          maxValue: 0,
                          maxRadius: 0
                        })
                      "
                    />
                  </template>
                  <template #default="{ $index }">
                    <el-button
                      type="text"
                      size="small"
                      icon="Delete"
                      @click="layerInfo.heatmapCircleRadius.splice($index, 1)"
                    />
                  </template>
                </el-table-column>
              </el-table>
            </el-form-item>
            <el-form-item prop="heatmapCircleMinzoom">
              <template #label>
                <el-tooltip
                  effect="dark"
                  content="设置地图缩放到某个级别下才显示热图的热力点"
                  placement="top-start"
                >
                  <el-icon style="font-size: 16px; margin: 4px 2px 0 0"
                    ><Warning
                  /></el-icon>
                </el-tooltip>
                <span>热力点显示级别：</span>
              </template>
              <el-slider
                :model-value="[layerInfo.heatmapCircleMinzoom, 18]"
                range
                show-stops
                :max="18"
                size="small"
                style="width: 400px"
                @update:model-value="
                  val => {
                    layerInfo.heatmapCircleMinzoom = val[0];
                  }
                "
              />
            </el-form-item>
          </template>
          <!-- 面图层属性 -->
          <template v-if="layerInfo.layerType === 30">
            <el-form-item label="边框颜色：" prop="borderColor">
              <div class="fill-color-list">
                <el-color-picker
                  v-model="layerInfo.borderColor"
                  color-format="rgb"
                  show-alpha
                  :predefine="borderColorList.map(e => e.typeName)"
                />
              </div>
            </el-form-item>
            <el-form-item label="边框线型：" prop="borderLine">
              <el-radio-group v-model="layerInfo.borderLine">
                <el-radio label="line">实线</el-radio>
                <el-radio label="dash">虚线</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="边框线粗：" prop="borderThickness">
              <el-slider
                v-model="layerInfo.borderThickness"
                show-stops
                :max="5"
              />
            </el-form-item>
            <el-form-item label="填充颜色：" prop="fillColor">
              <div class="fill-color-list">
                <el-color-picker
                  v-model="layerInfo.fillColor"
                  color-format="rgb"
                  show-alpha
                  :predefine="fillColorList.map(e => e.typeName)"
                />
              </div>
            </el-form-item>
          </template>
          <!-- 点图层属性 -->
          <template v-if="layerInfo.layerType === 10">
            <el-form-item>
              <template #label>
                <el-tooltip
                  effect="dark"
                  content="1、标记点位时，以当前点位设置保护范围（同心圆），范围内排除相同图层点位。2、检测到保护范围内已有相同图层点位时，弱排他只有警告提示，强排他将禁止标记动作"
                  placement="top-start"
                >
                  <el-icon style="font-size: 16px; margin: 4px 2px 0 0"
                    ><Warning
                  /></el-icon>
                </el-tooltip>
                <span>是否排他：</span>
              </template>
              <el-radio-group
                v-show="layerInfo.isSystemData !== 1"
                v-model="layerInfo.isExclusive"
              >
                <el-radio :label="0">否</el-radio>
                <el-radio :label="1">弱排他</el-radio>
                <el-radio :label="2">强排他</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item
              v-show="[1, 2].some(e => e === layerInfo.isExclusive)"
              label="排他距离(米)："
            >
              <el-input v-model="layerInfo.exclusiveRange" type="number" />
            </el-form-item>
            <el-form-item label="是否关联图层：">
              <el-radio-group v-model="layerInfo.isAssociation">
                <el-radio :label="1">是</el-radio>
                <el-radio :label="0">否</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item
              v-show="layerInfo.isAssociation === 1"
              label="关联图层绘制："
            >
              <el-table
                :data="layerInfo.associationList"
                style="width: 100%"
                border
                size="small"
              >
                <el-table-column label="选择" width="70">
                  <template #default="scope">
                    <el-switch
                      v-model="scope.row.isSelected"
                      :active-value="1"
                      :inactive-value="0"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="绘制类型" prop="name" />
                <el-table-column label="范围">
                  <template #default="scope">
                    <el-input
                      v-model="scope.row.time"
                      type="number"
                      placeholder=" "
                      :min="0"
                    >
                      <template #append>
                        {{ scope.row.code === 'bufferArea' ? 'm' : 'min' }}
                      </template>
                    </el-input>
                  </template>
                </el-table-column>
                <el-table-column label="关联图层">
                  <template #default="scope">
                    <el-select v-model="scope.row.layerId" style="width: 100%">
                      <el-option
                        v-for="item in linkPolygonLayer"
                        :key="item.id"
                        :label="item.name"
                        :value="item.id"
                      />
                    </el-select>
                  </template>
                </el-table-column>
              </el-table>
            </el-form-item>
            <el-form-item label="图标：" prop="icon">
              <el-input v-show="false" v-model="layerInfo.icon" />
              <el-upload
                class="icon-uploader"
                :action="`${baseURL}/SitesVision-system/layer/uploadIcon`"
                :show-file-list="false"
                :on-success="handleAvatarSuccess"
                :before-upload="beforeAvatarUpload"
                :disabled="layerInfo.isSystemData === 1"
              >
                <el-image
                  v-if="layerInfo.icon"
                  :src="fileUrl + layerInfo.icon"
                  class="avatar"
                  @click.stop
                />
                <el-icon
                  v-if="layerInfo.icon && layerInfo.isSystemData === 0"
                  class="delete-icon"
                  @click.stop="layerInfo.icon = ''"
                  ><Delete
                /></el-icon>
                <el-icon
                  v-else-if="!layerInfo.icon && layerInfo.isSystemData === 0"
                  class="uploader-icon"
                  ><Plus
                /></el-icon>
              </el-upload>
            </el-form-item>
            <el-form-item label="图标显示比例：">
              <el-slider
                v-model="layerInfo.iconDisplayScale"
                show-stops
                :max="2"
                :step="0.1"
                size="small"
                style="width: 400px"
              />
            </el-form-item>
          </template>
          <el-form-item prop="zoomLevelMin">
            <template #label>
              <el-tooltip
                effect="dark"
                content="设置地图缩放到哪些级别下才显示当前图层"
                placement="top-start"
              >
                <el-icon style="font-size: 16px; margin: 4px 2px 0 0"
                  ><Warning
                /></el-icon>
              </el-tooltip>
              <span>地图缩放级别控制：</span>
            </template>
            <el-slider
              v-model="layerInfo.zoomLevel"
              range
              show-stops
              :max="18"
              size="small"
              style="width: 400px"
            />
          </el-form-item>
        </el-form>
      </el-scrollbar>
    </el-dialog>
    <!-- 新增群组 -->
    <add-group v-model="addGroupVisible" @update-group="handleGetGroupList" />
    <!-- 编辑图层信息字段 -->
    <edit-layer-fields
      v-model="editLayerFieldsVisible"
      :layer-id="editLayerFieldsId"
      :data-code="editLayerFieldsDataCode"
    />
  </div>
</template>

<style scoped lang="scss">
.layer-set-container {
  height: 100%;

  .type-change-row {
    @include flex(row, flex-start, center);
    //padding-top: 20px;
    padding-left: 20px;

    .show-model {
      width: 64px;
      height: 30px;
      margin-left: auto;
      margin-right: 20px;
      @include flex(row, space-around, center);
      position: relative;
      background-color: #eee;
      border-radius: 5px;

      > svg {
        cursor: pointer;
        color: #333333;
        z-index: 2;
      }

      > div {
        position: absolute;
        height: 24px;
        width: 26px;
        background-color: white;
        transition: all 0.2s ease-in-out;
        border-radius: 2.5px;
        z-index: 1;
      }
    }
  }

  &::v-deep {
    .el-dialog__header {
      margin-right: 0 !important;
    }

    .table-box {
      margin-top: 0;
    }

    .el-alert__content {
      line-height: 14px;
    }

    .el-descriptions--small .el-descriptions__header {
      margin-bottom: 5px !important;
    }

    .el-input-group__append {
      width: 50px !important;
    }
  }
}

// 图层展示容器
.layer-display-container {
  align-content: flex-start;
  padding: 0 20px 20px;
  width: auto;
  overflow-y: auto;

  > div {
    width: 100%;
    @include flex(row, flex-start, flex-start);
    flex-wrap: wrap;
    position: relative;
    padding-top: 30px;
    padding-bottom: 20px;

    > h3 {
      position: absolute;
      top: 16px;
      left: 10px;
      font-size: 14px;
      border-left: 3px solid #0066ff;
      padding-left: 8px;
      height: 16px;
      line-height: 16px;
    }

    > div {
      display: flex;
      width: 100%;
      flex-wrap: wrap;
    }
    &::v-deep {
      .el-card {
        width: 320px;
        height: 150px;
        padding: 0;
        position: relative;
        margin: 10px;
        .el-card__body {
          padding: 0 !important;
          > .layer-setting-bg-image {
            width: 380px;
            height: 180px;
          }

          .layer-type-name {
            @include box-size(32px, 32px);
            border-radius: 5px;
            background-color: #0066ff;
            text-align: center;
            line-height: 32px;
            color: #fff;
            font-size: 15px;
            font-weight: 600;
            position: absolute;
            top: 0;
            left: 0;
          }

          .layer-info {
            position: absolute;
            bottom: 0;
            left: 0;
            width: 100%;
            padding: 5px;
            background-color: #f0f8ffb0;
            color: #000;
            font-size: 14px;
            @include flex(row, space-around, center);
          }

          > .layer-display {
            @include abs-position(true);
            @include flex(row, center, center);
            width: 100%;

            > .fill-layer {
              width: 60px;
              height: 60px;
              border-radius: 50%;
              margin-right: 10px;
            }

            > span {
              border: 1px solid #999999;
              background-color: white;
              border-radius: 5px;
              padding: 3px 5px;
              font-size: 13px;
              font-weight: 600;
            }
          }

          > .add-icon {
            margin-top: 52.5px;
            margin-left: 137.5px;
          }

          > .layer-setting-menu {
            position: absolute;
            top: 0;
            right: 5px;
          }

          > .masking-layer {
            position: absolute;
            top: 0;
            right: 0;
            bottom: 0;
            left: 0;
            background-color: rgb(223 223 223 / 53%);
          }
        }
      }
    }
  }
}

// 上传图标
.icon-uploader {
  &::v-deep {
    .el-upload {
      width: 100px;
      height: 100px;
      border: 1px dashed #efefef;
      border-radius: 6px;
      cursor: pointer;
      position: relative;
      overflow: hidden;
      transition: var(--el-transition-duration-fast);
    }

    .el-upload:hover {
      border-color: var(--el-color-primary);
    }

    .el-icon.uploader-icon {
      font-size: 28px;
      color: #8c939d;
      text-align: center;
    }

    .el-icon.delete-icon {
      font-size: 16px;
      color: #ff1919;
      position: absolute;
      top: 2px;
      right: 2px;
      cursor: pointer;
    }
  }
}

// 图层选择
.fill-color-list {
  @include flex(row, flex-start, flex-start);
  flex-wrap: wrap;

  &::v-deep {
    .el-color-picker {
      margin: 5px;

      .el-color-picker__trigger {
        width: 30px !important;
        height: 30px !important;
      }
    }
  }
}
</style>
