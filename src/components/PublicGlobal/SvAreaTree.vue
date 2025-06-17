<script setup lang="ts">
import { getDataArea } from '@/apis/common';
import { getAllProvinceAndCity } from '@/apis/user';
import pinyin from 'pinyin';

const emits = defineEmits(['selected']);

const selectedCounty = ref({
  code: '',
  cnName: ''
}); // 已选区县
const selectedCity = ref({
  code: '',
  cnName: ''
}); // 已选城市
const provinceList = ref<Array<DataArea>>([]); // 省
const filterProvinceList = ref<Array<DataArea>>([]); // 省
const ekey = ref<string[]>([]); // 省份拼音首字母
const selectedEkey = ref<string>('A');
const commonCitys = ref([
  { code: '110100', cnName: '北京', ekey: 'B', parentCode: '110000' },
  { code: '310100', cnName: '上海', ekey: 'S', parentCode: '310000' },
  { code: '440100', cnName: '广州', ekey: 'G', parentCode: '440000' },
  { code: '120100', cnName: '天津', ekey: 'T', parentCode: '120000' },
  { code: '500100', cnName: '重庆', ekey: 'C', parentCode: '500000' },
  { code: '440300', cnName: '深圳', ekey: 'G', parentCode: '440000' },
  { code: '420100', cnName: '武汉', ekey: 'H', parentCode: '420000' },
  { code: '320100', cnName: '南京', ekey: 'J', parentCode: '320000' },
  { code: '510100', cnName: '成都', ekey: 'S', parentCode: '510000' },
  { code: '330100', cnName: '杭州', ekey: 'Z', parentCode: '330000' },
  { code: '610100', cnName: '西安', ekey: 'S', parentCode: '610000' },
  { code: '530100', cnName: '昆明', ekey: 'Y', parentCode: '530000' },
  { code: '430100', cnName: '长沙', ekey: 'H', parentCode: '430000' },
  { code: '370200', cnName: '青岛', ekey: 'S', parentCode: '370000' },
  { code: '210100', cnName: '沈阳', ekey: 'L', parentCode: '210000' },
  { code: '410100', cnName: '郑州', ekey: 'H', parentCode: '410000' },
  { code: '350200', cnName: '厦门', ekey: 'F', parentCode: '350000' },
  { code: '320500', cnName: '苏州', ekey: 'J', parentCode: '320000' },
  { code: '330200', cnName: '宁波', ekey: 'Z', parentCode: '330000' },
  { code: '210200', cnName: '大连', ekey: 'L', parentCode: '210000' }
]);

// 省份首字母缩写查找省份列表
const handleClickEkey = (e: string) => {
  selectedEkey.value = e;
  filterProvinceList.value = provinceList.value.filter(
    e => e.ekey === selectedEkey.value
  );
  selectedCity.value = {
    code: '',
    cnName: ''
  };
  selectedCounty.value = {
    code: '',
    cnName: ''
  };
  filterProvinceList.value.forEach((e: any) => {
    e.selectedCity = {
      code: '',
      cnName: ''
    };
    e.selectedCounty = {
      code: '',
      cnName: ''
    };
  });
};

// 常见城市查找省份以及下属区县
const handleCommonClickCity = async (e: any) => {
  selectedEkey.value = e.ekey;
  filterProvinceList.value = provinceList.value.filter(
    j => j.code === e.parentCode
  );
  selectedCity.value = {
    code: e.code,
    cnName: e.cnName
  };
  selectedCounty.value = {
    code: '',
    cnName: ''
  };
  const _province = filterProvinceList.value[0];
  _province.selectedCity = selectedCity.value;
  _province.selectedCounty = selectedCounty.value;
  _province.loading = true;
  _province.countyList = await getDataArea(e.code, 103).finally(() => {
    _province.loading = false;
  });
};

// 查找选中城市下属区县
const handleClickCity = async (e: any, j: any) => {
  selectedCity.value = {
    code: j.code,
    cnName: j.cnName
  };
  selectedCounty.value = {
    code: '',
    cnName: ''
  };
  e.selectedCity = selectedCity.value;
  e.selectedCounty = selectedCounty.value;
  e.loading = true;
  e.countyList = await getDataArea(j.code, 103).finally(() => {
    e.loading = false;
  });
};

// 复位选中值
const handleResetSelectedCity = (e: any) => {
  e.selectedCity = {
    code: '',
    cnName: ''
  };
  e.selectedCounty = {
    code: '',
    cnName: ''
  };
  selectedCity.value = {
    code: '',
    cnName: ''
  };
  selectedCounty.value = {
    code: '',
    cnName: ''
  };
};

// 确认选取区县，抛出数据
const handleClickCounty = (e: any, l: any) => {
  selectedCounty.value = {
    code: l.code,
    cnName: l.cnName,
    geom: l.geom
  };
  e.selectedCounty = selectedCounty.value;
  emits('selected', selectedCity.value, selectedCounty.value);
};

onBeforeMount(() => {
  // 省份列表
  ekey.value = [];
  getAllProvinceAndCity().then(res => {
    const { code, data } = res;
    if (code === 200) {
      provinceList.length = 0;
      provinceList.value = data;
      provinceList.value.forEach((e: any) => {
        const spell = pinyin(e.cnName, {
          style: pinyin.STYLE_NORMAL // 拼音风格
        }).join('');
        e.ekey = spell.charAt(0).toUpperCase();
        e.selectedCity = {
          code: '',
          cnName: ''
        };
        e.selectedCounty = {
          code: '',
          cnName: ''
        };
        e.loading = false;
        if (!ekey.value.includes(e.ekey)) ekey.value.push(e.ekey);
      });
      ekey.value = ekey.value.sort();
      handleClickEkey('A');
    }
  });
});
</script>

<template>
  <div class="sv-area-tree">
    <div class="sv-area-tree_header">
      <span>已选：</span>
      <span>{{ selectedCounty.cnName }}</span>
    </div>
    <div class="sv-area-tree_city-list">
      <span
        v-for="(e, i) in commonCitys"
        :key="i"
        :class="{ selected: e.code === selectedCity.code }"
        @click="handleCommonClickCity(e)"
        >{{ e.cnName }}</span
      >
    </div>
    <div class="sv-area-tree_province-list">
      <span
        v-for="(e, i) in ekey"
        :key="i"
        :class="{ selected: e === selectedEkey }"
        @click="handleClickEkey(e)"
        >{{ e }}</span
      >
    </div>
    <div class="sv-area-tree_content">
      <div
        v-for="(e, i) in filterProvinceList"
        :key="i"
        class="sv-area-tree_item"
      >
        <div class="sv-area-tree_item-title">
          <span style="color: #045fb4; margin-right: 5px">{{ e.ekey }}</span>
          <span>{{ e.cnName }}</span>
          <span>：</span>
          <el-tag
            v-show="e.selectedCity.code"
            closable
            @close="handleResetSelectedCity(e)"
            >{{ e.selectedCity.cnName }}</el-tag
          >
          <el-tag v-show="e.selectedCounty.code" class="mg-l-5">{{
            e.selectedCounty.cnName
          }}</el-tag>
        </div>
        <div v-show="!e.selectedCity.code" v-loading="e.loading">
          <el-tag
            v-for="(j, k) in e.childList"
            :key="k"
            style="margin: 5px; cursor: pointer"
            type="info"
            @click="handleClickCity(e, j)"
            >{{ j.cnName }}</el-tag
          >
        </div>
        <div v-show="e.selectedCity.code" v-loading="e.loading">
          <el-tag
            v-for="(l, m) in e.countyList"
            :key="m"
            style="margin: 5px; cursor: pointer"
            type="info"
            @click="handleClickCounty(e, l)"
            >{{ l.cnName }}</el-tag
          >
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.sv-area-tree {
  width: 480px;

  &::v-deep {
    .el-tag--info {
      border-color: #ababab !important;
    }
    .el-tag--info .el-tag__content {
      color: #666 !important;
    }
  }

  .sv-area-tree_header {
    padding: 10px 15px;
    font-size: 15px;
    font-weight: 600;
    border-bottom: 1px solid #e6e6e6;
  }

  .sv-area-tree_city-list {
    @include flex(row, flex-start, center);
    flex-wrap: wrap;
    padding: 10px 15px 0;

    > span {
      cursor: pointer;
      font-weight: 600;
      margin-right: 5px;
      margin-bottom: 10px;
      font-size: 13px;
      width: 40px;
      text-align: center;

      &.selected {
        color: #045fb4;
      }
    }
  }

  .sv-area-tree_province-list {
    @include flex(row, flex-start, center);
    padding: 5px 15px 10px;

    > span {
      cursor: pointer;
      font-weight: 600;
      margin-right: 6px;
      font-size: 13px;

      &:nth-child(3n) {
        margin-right: 20px;
      }

      &.selected {
        color: #045fb4;
      }
    }
  }

  .sv-area-tree_content {
    background-color: #f8f8f8;
    padding: 10px;
    max-height: 300px;
    overflow-y: auto;

    .sv-area-tree_item {
      background-color: #f2f2f2;
      padding: 5px;
      margin-bottom: 15px;

      .sv-area-tree_item-title {
        height: 24px;
        font-size: 15px;
        font-weight: 600;
      }
    }
  }
}
</style>
