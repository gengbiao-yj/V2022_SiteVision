/**
 * 业务
 */
import { http } from '@/plugin/Axios/index';
import qs from 'qs';

/*  用户
------------------------------------------------ */
// 登录
function login(Data: UserLoginParams) {
  return http.request<ResponseResult<UserLogin>>({
    url: '/user/login',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 用户信息修改
function saveUser(Data: UserLogin) {
  return http.request<ResponseResult<UserLogin>>({
    url: '/user/saveUser',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取企业信息
function getCustInfo(Data: { cusNo: string }) {
  return http.request<ResponseResult<object>>({
    url: '/user/getCustInfo',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 用户密码修改
function changPwd(Data: changePwdParams) {
  return http.request<ResponseResult<object>>({
    url: '/user/changPwd',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取权限
function getUserAuthorities(Data: { userId: number }) {
  return http.request<ResponseResult<Array<PermissionItem>>>({
    url: '/user/getUserAuthorities',
    method: 'post',
    data: qs.stringify(Data)
  });
}

/*  通用
------------------------------------------------ */
// 省市区查询
function dataArea(Data: DataAreaParams) {
  return http.request<ResponseResult<Array<DataArea>>>({
    url: '/common/dataArea',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 图片上传
function uploadImage(Data: object) {
  return http.request<ResponseResult<UploadImg>>({
    url: '/common/uploadImage',
    method: 'post',
    data: Data
  });
}

// 品牌信息编辑
function updateCusbrand(Data: BrandInfo) {
  return http.request<
    ResponseResult<{
      code: string;
      data: string;
      message: string;
    }>
  >({
    url: '/common/updateCusbrand',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 品牌删除
function deleteCusbrand(Data: { brandId: number }) {
  return http.request<
    ResponseResult<{
      code: string;
      data: string;
      message: string;
    }>
  >({
    url: '/common/deleteCusbrand',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 新增品牌信息
function insertCusbrand(Data: BrandInfo) {
  return http.request<
    ResponseResult<{
      code: string;
      data: string;
      message: string;
    }>
  >({
    url: '/common/insertCusbrand',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 查询字典
function dataTypeByTypeID(Data: { typeID: number | string }) {
  return http.request<ResponseResult<Array<DictionaryItem>>>({
    url: '/common/dataTypeByTypeID',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 查询图例筛选数据
function getLegendList(Data: { cusNo: string; userId?: number }) {
  return http.request<ResponseResult<any>>({
    url: '/common/legend',
    method: 'get',
    params: Data
  });
}

// 获取底图配置
function getAmapTypeList(Data: { userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/common/initMap',
    method: 'post',
    params: Data
  });
}

/*  列表数据
------------------------------------------------ */
// 机会点列表
function listViewSites(Data: ListViewParams) {
  return http.request<ResponseResult<ListView>>({
    url: '/listView/sites',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 门店列表
function listViewStores(Data: ListViewParams) {
  return http.request<ResponseResult<ListView>>({
    url: '/listView/stores',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 关注竞品店列表
function listViewCompetitors(Data: ListViewParams) {
  return http.request<ResponseResult<ListView>>({
    url: '/listView/competitor',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 已有商圈列表
function listViewTas(Data: ListViewParams) {
  return http.request<ResponseResult<ListView>>({
    url: '/listView/ta',
    method: 'post',
    data: qs.stringify(Data)
  });
}

/*  系统管理
------------------------------------------------ */
// 获取企业信息
function getCompanyInfo(Data: { cusNo: string }) {
  return http.request<ResponseResult<Company>>({
    url: '/system/companyInfo',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 保存企业信息
function saveCompanyInfo(Data: CompanyInfo) {
  return http.request<
    ResponseResult<{
      content: string; // 返回消息
      type: string; // 消息类型
    }>
  >({
    url: '/system/saveCompanyInfo',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取图层样式
function getMapStyle(Data: { cusNo: string }) {
  return http.request<ResponseResult<Array<MapStyle>>>({
    url: '/system/mapStyle',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 保存图层样式
function saveMapStyle(Data: MapStyle) {
  return http.request<
    ResponseResult<{
      code: string;
      data: string;
      message: string;
    }>
  >({
    url: '/system/saveMapStyle',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 城市维护列表
function cusAllCityList(Data: { cusNo: string }) {
  return http.request<ResponseResult<CusCityList>>({
    url: '/system/cusAllCityList',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 保存城市维护列表
function saveCusCity(Data: { cityCode: string; cusNo: string }) {
  return http.request<
    ResponseResult<{
      type: string;
      content: string;
    }>
  >({
    url: '/system/saveCusCity',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取字典表
function getDistList(Data: {
  cusNo: string;
  param: string;
  pageSize: number;
  pageNum: number;
}) {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/system/getDistList',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取字典表根据状态查，不带分页，用于所属上级，字典tab项
function getCustDistList(Data: { cusNo: string }) {
  return http.request<ResponseResult<Array<Dictionary>>>({
    url: '/system/getCustDistList',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 保存字典设置
function saveCustDist(Data: Dictionary) {
  return http.request<ResponseResult<Array<Dictionary>>>({
    url: '/system/saveCustDist',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 保存字典项设置
function saveCustDistItemInfo(Data: DictionaryItem) {
  return http.request<ResponseResult<number>>({
    url: '/system/saveCustDistItemInfo',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 删除字典
function delCustDist(Data: { distId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/system/delCustDist',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 删除字典项
function delCustDistItem(Data: { itemId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/system/delCustDistItem',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取字典信息
function getCustDistInfo(Data: { cusNo: string; distId: number }) {
  return http.request<ResponseResult<Array<DictionaryItem>>>({
    url: '/system/getCustDistInfo',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取字典的字典项列表
function getCustDistItemList(Data: {
  typeCode: string;
  cusNo: string;
  joinCode: string;
  param: string;
}) {
  return http.request<ResponseResult<Array<DictionaryItem>>>({
    url: '/system/getCustDistItemList',
    method: 'post',
    data: qs.stringify(Data)
  });
}

/*  地图
------------------------------------------------ */
// 图例筛选 用于获取对于点、线、面图层数据
function handleGetLayerData(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/map/sign',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 图例筛选-记录选中图层
function recordUserLayers(Data: {
  userId: number;
  layerId: string;
  disableLayerId: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/map/recordUserLayers',
    method: 'post',
    params: Data
  });
}

// 搜索栏配置列表
function getSearchConfig(Data: { cusNo: string }) {
  return http.request<ResponseResult<SearchConfig[]>>({
    url: '/map/search',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取图层可视属性设置列表
function getVisualAttributesInfo(Data: { layerId: number; userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/map/getVisualAttributesInfo',
    method: 'post',
    params: Data
  });
}

// 保存图层可视属性设置列表
function addLayersAttribute(Data: {
  layerId: number;
  userId: number;
  attribute: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/map/addLayersAttribute',
    method: 'post',
    params: Data
  });
}

// 保存书签列表
function saveUserBookmark(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/map/saveUserBookmark',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8'
    },
    method: 'post',
    data: Data
  });
}

// 获取标绘标签
function getUserPlotTags(Data: { userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/map/getUserPlotTags',
    method: 'post',
    params: Data
  });
}

// 保存标绘标签
function saveUserPlotTags(Data: { list: any[]; userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/map/saveUserPlotTags',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8'
    },
    method: 'post',
    data: Data
  });
}

// 删除标绘标签
function delUserPlot(Data: { plotId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/map/delUserPlot',
    method: 'post',
    params: Data
  });
}

// 由标签获取标绘信息
function getUserPlot(Data: { userId: number; plotTagId: string }) {
  return http.request<ResponseResult<any>>({
    url: '/map/getUserPlot',
    method: 'post',
    params: Data
  });
}

// 保存标绘信息（点、线、面、圆、等时圈、文本）
function saveUserPlot(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/map/saveUserPlot',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8'
    },
    method: 'post',
    data: Data
  });
}

// 获取书签列表
function getUserBookmark(Data: { userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/map/getUserBookmark',
    method: 'post',
    params: Data
  });
}

function handleGetSiteDetail(Data: {
  cusNo: string;
  siteId: number;
  longitude: number;
  latitude: number;
}) {
  return http.request<ResponseResult<any>>({
    url: '/mark/siteDetail',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取点位图层点信息
function getPointInfo(Data: {
  layerId: number;
  pointId: number;
  evaluationType: number | undefined;
  cusNo: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/mark/getPointInfo',
    method: 'post',
    params: Data
  });
}

// 保存图层点信息
function savePointInfo(Data: any) {
  return http.request<ResponseResult<number>>({
    url: '/mark/savePointInfo',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8'
    },
    method: 'post',
    data: Data
  });
}

// 删除图层点信息
function delPointInfo(Data: { pointId: number; layerId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/mark/delPoint',
    method: 'post',
    params: Data
  });
}

// 获取图层列表
function getLayersList(Data: {
  cusNo: string;
  layerType: 10 | 20 | 30; // 对应点、线、面
}) {
  return http.request<ResponseResult<any>>({
    url: '/layers/getLayersList',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取内置图层列表
function getSysLayersList(Data: {
  cusNo: string;
  layerType: 10 | 20 | 30; // 对应点、线、面
}) {
  return http.request<ResponseResult<any>>({
    url: '/layers/getSysLayersList',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取图层编辑-群组下拉项
function getGroupList(Data: { cusNo: string }) {
  return http.request<ResponseResult<any>>({
    url: '/layers/getGroupList',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取图层编辑-自有数据下拉项
function getSystemLayerData(Data: { layerType: 10 | 20 | 30 }) {
  return http.request<ResponseResult<SysDataOption[]>>({
    url: '/layers/getSystemLayerData',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 获取图层编辑-自有数据下拉项 (admin 编辑)
function getSysLayersDataList(Data: { layerType: 10 | 20 | 30 }) {
  return http.request<ResponseResult<SysDataOption[]>>({
    url: '/layers/getSysLayersDataList',
    method: 'post',
    data: qs.stringify(Data)
  });
}

// 保存群组数据 delLayerGroup
function saveGroupSort(Data: any[]) {
  return http.request<ResponseResult<number>>({
    url: '/layers/saveGroupSort ',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8'
    },
    method: 'post',
    data: Data
  });
}

// 删除群组 saveLayersBasicInfo
function delLayerGroup(Data: { groupId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/layers/delLayerGroup',
    // headers: {
    //   'Content-Type': 'application/json;charset=UTF-8'
    // },
    method: 'post',
    params: Data
  });
}

// 保存图层信息
function saveLayersBasicInfo(Data: any) {
  return http.request<ResponseResult<number>>({
    url: '/layers/saveLayersBasicInfo',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8'
    },
    method: 'post',
    data: Data
  });
}

// 保存图层信息(admin编辑
function saveSysLayersInfo(Data: any) {
  return http.request<ResponseResult<number>>({
    url: '/layers/saveSysLayersInfo',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8'
    },
    method: 'post',
    data: Data
  });
}

// 删除图层
function delLayersInfo(Data: { layerId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/layers/delLayersInfo',
    method: 'post',
    params: Data
  });
}

// 获取图层信息字段
function getLayerAttributeInfo(Data: {
  layerId: number;
  dataCode: string | undefined;
}) {
  return http.request<ResponseResult<any>>({
    url: '/layers/getLayerAttributeInfo',
    method: 'post',
    params: Data
  });
}

// 保存图层信息字段
function saveLayerAttributeInfo(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/layers/saveLayerAttributeInfo',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8'
    },
    method: 'post',
    data: Data
  });
}

// 获取图层信息字段(admin编辑)
function getSysLayerAttributeInfo(Data: {
  layerId: number;
  dataCode: string | undefined;
}) {
  return http.request<ResponseResult<any>>({
    url: '/layers/getSysLayerAttributeInfo',
    method: 'post',
    params: Data
  });
}

// 保存图层信息字段(admin编辑)
function saveSysLayerAttributeInfo(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/layers/saveSysLayerAttributeInfo',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8'
    },
    method: 'post',
    data: Data
  });
}

export {
  login,
  dataArea,
  listViewSites,
  listViewStores,
  listViewCompetitors,
  listViewTas,
  uploadImage,
  saveUser,
  changPwd,
  getCompanyInfo,
  saveCompanyInfo,
  updateCusbrand,
  insertCusbrand,
  deleteCusbrand,
  getMapStyle,
  saveMapStyle,
  cusAllCityList,
  saveCusCity,
  dataTypeByTypeID,
  getUserAuthorities,
  getCustInfo,
  getDistList,
  delCustDist,
  getCustDistInfo,
  getLegendList,
  handleGetLayerData,
  getCustDistList,
  saveCustDist,
  getCustDistItemList,
  saveCustDistItemInfo,
  delCustDistItem,
  handleGetSiteDetail,
  getLayersList,
  getGroupList,
  getSystemLayerData,
  saveGroupSort,
  delLayerGroup,
  saveLayersBasicInfo,
  delLayersInfo,
  getLayerAttributeInfo,
  saveLayerAttributeInfo,
  getPointInfo,
  savePointInfo,
  getSearchConfig,
  recordUserLayers,
  delPointInfo,
  getVisualAttributesInfo,
  addLayersAttribute,
  getAmapTypeList,
  saveUserBookmark,
  getUserBookmark,
  getUserPlotTags,
  saveUserPlotTags,
  saveUserPlot,
  getUserPlot,
  getSysLayersList,
  getSysLayersDataList,
  saveSysLayersInfo,
  getSysLayerAttributeInfo,
  saveSysLayerAttributeInfo,
  delUserPlot
};
