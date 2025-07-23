/**
 * 业务
 */
import { http } from '@/plugin/Axios/index';

/*  用户
------------------------------------------------ */
// 登录
function login(Data: UserLoginParams) {
  return http.request<ResponseResult<UserLogin>>({
    url: '/SitesVision-system/user/login',
    method: 'post',
    data: Data
  });
}
// 内嵌免登录
function authLogin(data: {
  code: string;
  cusNo: string;
  projectId: string;
  platuserid: string;
}) {
  return http.request<ResponseResult<UserLogin>>({
    url: '/SitesVision-system/user/auth',
    method: 'post',
    data
  });
}
// 注册用户
function addUser(Data: {
  industry: string;
  pwd: string;
  userName: string;
  phone: string;
}) {
  return http.request<ResponseResult<UserLogin>>({
    url: '/SitesVision-system/user/addUser',
    method: 'post',
    data: Data
  });
}

// 用户信息修改
function saveUser(Data: UserLogin) {
  return http.request<ResponseResult<UserLogin>>({
    url: '/SitesVision-system/user/saveUser',
    method: 'post',
    data: Data
  });
}

// 获取企业信息
function getCustInfo(Data: { cusNo: string }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/user/getCusInfo',
    method: 'post',
    data: Data
  });
}

// 用户密码修改
function changPwd(Data: changePwdParams) {
  return http.request<ResponseResult<object>>({
    url: '/SitesVision-system/user/changPwd',
    method: 'post',
    data: Data
  });
}

// 获取权限
function getUserAuthorities(Data: { userId: number }) {
  return http.request<ResponseResult<Array<PermissionItem>>>({
    url: '/SitesVision-system/user/getUserAuthorities',
    method: 'post',
    data: Data
  });
}

/*  通用
------------------------------------------------ */
// 省市区查询
function dataArea(Data: DataAreaParams) {
  return http.request<ResponseResult<Array<DataArea>>>({
    url: '/SitesVision-system/map/getAreaData',
    method: 'post',
    data: Data
  });
}

// 省市列表
function getAllProvinceAndCity() {
  return http.request<ResponseResult<Array<DataArea>>>({
    url: '/SitesVision-mapdata/dictionary/getAllProvinceAndCity',
    method: 'post'
  });
}

// 图片上传
function uploadImage(Data: object) {
  return http.request<ResponseResult<UploadImg>>({
    url: '/SitesVision-system/map/uploadImage',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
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
    url: '/planning/common/updateCusbrand',
    method: 'post',
    data: Data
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
    url: '/planning/common/deleteCusbrand',
    method: 'post',
    data: Data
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
    url: '/planning/common/insertCusbrand',
    method: 'post',
    data: Data
  });
}

// 查询字典
function dataTypeByTypeID(Data: { typeID: number | string }) {
  return http.request<ResponseResult<Array<DictionaryItem>>>({
    url: '/SitesVision-mapdata/dictionary/getDictDataByTypeID',
    method: 'post',
    data: Data
  });
}

// 获取行业下拉项
function getCategoryListByCode() {
  return http.request<ResponseResult<Array<any>>>({
    url: '/SitesVision-mapdata/dictionary/getCategoryListByCode',
    method: 'post'
  });
}

// 获取所有行业、类别
function getAllCategory() {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/dictionary/getAllCategory',
    method: 'post'
  });
}

// 查询图例筛选数据
function getLegendList(Data: { cusNo: string; userId?: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/legend',
    method: 'post',
    data: Data
  });
}

// 获取底图配置
function getAmapTypeList(Data: { userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/initMap',
    method: 'post',
    data: Data
  });
}

/*  列表数据
------------------------------------------------ */
// 机会点列表
function listViewSites(Data: ListViewParams) {
  return http.request<ResponseResult<ListView>>({
    url: '/planning/listView/sites',
    method: 'post',
    data: Data
  });
}

// 门店列表
function listViewStores(Data: ListViewParams) {
  return http.request<ResponseResult<ListView>>({
    url: '/planning/listView/stores',
    method: 'post',
    data: Data
  });
}

// 关注竞品店列表
function listViewCompetitors(Data: ListViewParams) {
  return http.request<ResponseResult<ListView>>({
    url: '/planning/listView/competitor',
    method: 'post',
    data: Data
  });
}

// 已有商圈列表
function listViewTas(Data: ListViewParams) {
  return http.request<ResponseResult<ListView>>({
    url: '/planning/listView/ta',
    method: 'post',
    data: Data
  });
}

/*  系统管理
------------------------------------------------ */
// 获取企业信息
function getCompanyInfo(Data: { cusNo: string }) {
  return http.request<ResponseResult<Company>>({
    url: '/planning/system/companyInfo',
    method: 'post',
    data: Data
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
    url: '/planning/system/saveCompanyInfo',
    method: 'post',
    data: Data
  });
}

// 获取图层样式
function getMapStyle(Data: { cusNo: string }) {
  return http.request<ResponseResult<Array<MapStyle>>>({
    url: '/planning/system/mapStyle',
    method: 'post',
    data: Data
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
    url: '/planning/system/saveMapStyle',
    method: 'post',
    data: Data
  });
}

// 城市维护列表
function cusAllCityList(Data: { cusNo: string }) {
  return http.request<ResponseResult<CusCityList>>({
    url: '/planning/system/cusAllCityList',
    method: 'post',
    data: Data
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
    url: '/planning/system/saveCusCity',
    method: 'post',
    data: Data
  });
}

// 获取用户字典表
function getDistList(Data: {
  cusNo: string;
  param: string;
  pageSize: number;
  pageNum: number;
}) {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/SitesVision-system/cusDictionary/getCusDictList',
    method: 'post',
    data: Data
  });
}

// 获取用户工具栏展示模式列表
function getCusModeList(Data: {
  cusNo: string;
  param: string;
  pageSize: number;
  pageNum: number;
}) {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/SitesVision-system/customer/getCusModeList',
    method: 'post',
    data: Data
  });
}

// 获取对外接口列表
function getCusApiList(Data: {
  cusNo: string;
  param: string;
  pageSize: number;
  pageNum: number;
}) {
  return http.request<ResponseResult<{ total: number; data: Array<any> }>>({
    url: '/SitesVision-system/customer/getCusApiList',
    method: 'post',
    data: Data
  });
}

// 获取系统字典表
function getDataTypeList(Data: {
  param: string;
  pageSize: number;
  pageNum: number;
}) {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/SitesVision-mapdata/dictionary/getDataTypeList',
    method: 'post',
    data: Data
  });
}

// 获取字典表根据状态查，不带分页，用于所属上级，字典tab项
function getCustDistList(Data: { cusNo: string }) {
  return http.request<ResponseResult<Array<Dictionary>>>({
    url: '/SitesVision-system/cusDictionary/getCusDictData',
    method: 'post',
    data: Data
  });
}

// 保存用户字典
function saveCustDist(Data: Dictionary) {
  return http.request<ResponseResult<Array<Dictionary>>>({
    url: '/SitesVision-system/cusDictionary/saveCusDict',
    method: 'post',
    data: Data
  });
}

// 保存客户工具栏模式
function saveCusModeInfo(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/customer/saveCusModeInfo',
    method: 'post',
    data: Data
  });
}

// 保存对外接口配置
function saveCusApiInfo(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/customer/saveCusApiInfo',
    method: 'post',
    data: Data
  });
}

// 保存系统字典
function saveDataType(Data: Dictionary) {
  return http.request<ResponseResult<Array<Dictionary>>>({
    url: '/SitesVision-mapdata/dictionary/saveDataType',
    method: 'post',
    data: Data
  });
}

// 保存字典项设置
function saveCustDistItemInfo(Data: DictionaryItem) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/cusDictionary/saveCusDictItemInfo',
    method: 'post',
    data: Data
  });
}

// 删除用户字典
function delCustDist(Data: { distId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/cusDictionary/delCusDictById',
    method: 'post',
    data: Data
  });
}

// 删除工具栏展现模式
function delCusMode(Data: { modeId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/customer/delCusMode',
    method: 'post',
    data: Data
  });
}

// 删除对外接口配置
function delCusApi(Data: { apiId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/customer/delCusApi',
    method: 'post',
    data: Data
  });
}

// 删除系统字典-字典项
function delDataType(Data: { dataId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-mapdata/dictionary/delDataType',
    method: 'post',
    data: Data
  });
}

// 删除字典项
function delCustDistItem(Data: { itemId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/cusDictionary/delCusDictItemById',
    method: 'post',
    data: Data
  });
}

// 获取字典信息
function getCustDistInfo(Data: { cusNo: string; distId: number }) {
  return http.request<ResponseResult<Array<DictionaryItem>>>({
    url: '/planning/system/getCustDistInfo',
    method: 'post',
    data: Data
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
    url: '/SitesVision-system/cusDictionary/getCusDictItemList',
    method: 'post',
    data: Data
  });
}

/*  地图
------------------------------------------------ */
// 图例筛选 用于获取对于点、线、面图层数据
function handleGetLayerData(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/sign',
    method: 'post',
    data: Data
  });
}

// 图例筛选-记录选中图层
function recordUserLayers(Data: {
  userId: number;
  layerIds?: string;
  disableLayerId?: string;
  mapCode?: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/recordUserLayers',
    method: 'post',
    data: Data
  });
}

// 搜索栏配置列表
function getSearchConfig(Data: { cusNo: string }) {
  return http.request<ResponseResult<SearchConfig[]>>({
    url: '/SitesVision-system/map/search',
    method: 'post',
    data: Data
  });
}

// 获取图层可视属性设置列表
function getVisualAttributesInfo(Data: { layerId: number; userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/getVisualAttributesInfo',
    method: 'post',
    data: Data
  });
}

// 保存图层可视属性设置列表
function addLayersAttribute(Data: {
  layerId: number;
  userId: number;
  attribute: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/addLayersAttribute',
    method: 'post',
    data: Data
  });
}

// 保存书签列表
function saveUserBookmark(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/saveUserBookmark',
    method: 'post',
    data: Data
  });
}

// 获取标绘标签
function getUserPlotTags(Data: { userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/getUserPlotTags',
    method: 'post',
    data: Data
  });
}

// 保存标绘标签
function saveUserPlotTags(Data: { list: any[]; userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/saveUserPlotTags',
    method: 'post',
    data: Data
  });
}

// 删除标绘标签
function delUserPlot(Data: { plotId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/delUserPlot',
    method: 'post',
    data: Data
  });
}

// 由标签获取标绘信息
function getUserPlot(Data: { userId: number; plotTagId: string }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/getUserPlot',
    method: 'post',
    data: Data
  });
}

// 保存标绘信息（点、线、面、圆、等时圈、文本）
function saveUserPlot(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/saveUserPlot',
    method: 'post',
    data: Data
  });
}

// 获取书签列表
function getUserBookmark(Data: { userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/getUserBookmark',
    method: 'post',
    data: Data
  });
}

function handleGetSiteDetail(Data: {
  cusNo: string;
  siteId: number;
  longitude: number;
  latitude: number;
}) {
  return http.request<ResponseResult<any>>({
    url: '/planning/mark/siteDetail',
    method: 'post',
    data: Data
  });
}

// 获取点位图层点信息
function getPointInfo(Data: {
  layerId: number;
  pointId: number;
  evaluationType?: number | undefined;
  cusNo?: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/map/getPointInfo',
    method: 'post',
    data: Data
  });
}

// 保存图层点、线、面、热力图信息
function savePointInfo(Data: any) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/map/savePointInfo',
    method: 'post',
    data: Data
  });
}

// 保存关联面图层信息
function saveAssociationPointInfo(Data: any) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/map/saveAssociationPointInfo',
    method: 'post',
    data: Data
  });
}

// 删除图层点信息
function delPointInfo(Data: { pointId: number; layerId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/map/delPoint',
    method: 'post',
    data: Data
  });
}

// 获取图层列表
function getLayersList(Data: {
  cusNo: string;
  layerType: 10 | 20 | 30; // 对应点、线、面
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/layer/getLayersList',
    method: 'post',
    data: Data
  });
}

// 获取内置图层列表
function getSysLayersList(Data: {
  cusNo: string;
  layerType: 10 | 20 | 30; // 对应点、线、面
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/syslayer/getSysLayersList',
    method: 'post',
    data: Data
  });
}

// 获取区域信息
function getDistrictDataByCode(Data: { districtCode: string }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/common/getDistrictDataByCode',
    method: 'post',
    data: Data
  });
}

// 获取商圈分析信息
function getBusinessDataByLocation(Data: {
  location: any;
  provinceCode: string;
  longitude: number;
  latitude: number;
  cusNo: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/common/getBusinessDataByLocation',
    method: 'post',
    data: Data
  });
}

// 获取人口客流分析信息
function getPopulationDataByLocation(Data: { location: any }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/common/getPopulationDataByLocation',
    method: 'post',
    data: Data
  });
}

// 获取交通简要分析信息
function getTrafficDataByLocation(Data: { location: any }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/common/getTrafficDataByLocation',
    method: 'post',
    data: Data
  });
}

// 获取竞品简要分析信息
function getCompetitorDataByLocation(Data: { location: any; cusNo: string }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/common/getCompetitorDataByLocation',
    method: 'post',
    data: Data
  });
}

// 获取图层编辑-群组下拉项
function getGroupList(Data: { cusNo: string }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/layer/getGroupList',
    method: 'post',
    data: Data
  });
}

// 获取图层编辑-自有数据下拉项 Data: { layerType: 10 | 20 | 30 }
function getSystemLayerData() {
  return Promise.resolve({
    code: 200,
    data: []
  });
  // return http.request<ResponseResult<SysDataOption[]>>({
  //   url: '/planning/layers/getSystemLayerData',
  //   method: 'post',
  //   data: Data
  // });
}

// 获取图层编辑-自有数据下拉项 (admin 编辑)
function getSysLayersDataList(Data: { layerType: 10 | 20 | 30 }) {
  return http.request<ResponseResult<SysDataOption[]>>({
    url: '/SitesVision-mapdata/syslayer/getSysLayersDataList',
    method: 'post',
    data: Data
  });
}

// 保存群组数据 delLayerGroup
function saveGroupSort(Data: any[]) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/layer/saveGroupSort',
    method: 'post',
    data: Data
  });
}

// 删除群组
function delLayerGroup(Data: { groupId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/layer/delLayerGroup',
    method: 'post',
    data: Data
  });
}

// 保存图层信息
function saveLayersBasicInfo(Data: any) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/layer/saveLayersBasicInfo',
    method: 'post',
    data: Data
  });
}

// 保存图层信息(admin编辑
function saveSysLayersInfo(Data: any) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-mapdata/syslayer/saveSysLayersInfo',
    method: 'post',
    data: Data
  });
}

// 删除图层
function delLayersInfo(Data: { layerId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/layer/delLayersInfo',
    method: 'post',
    data: Data
  });
}

// 删除系统图层
function delSysLayer(Data: { layerId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-mapdata/syslayer/delSysLayer',
    method: 'post',
    data: Data
  });
}

// 获取图层信息字段
function getLayerAttributeInfo(Data: {
  layerId: number;
  dataCode: string | undefined;
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/layer/getLayerAttributeInfo',
    method: 'post',
    data: Data
  });
}

// 保存图层信息字段
function saveLayerAttributeInfo(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/layer/saveLayerAttributeInfo',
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
    url: '/SitesVision-mapdata/syslayer/getSysLayerAttributeInfo',
    method: 'post',
    data: Data
  });
}

// 保存图层信息字段(admin编辑)
function saveSysLayerAttributeInfo(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/syslayer/saveSysLayerAttributeInfo',
    method: 'post',
    data: Data
  });
}

// 系统设置》客户管理- 获取列表
function getCustomerList(Data: { param: string; pageSize: any; pageNum: any }) {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/SitesVision-system/customer/getCustomerList',
    method: 'post',
    data: Data
  });
}

// 系统设置》客户管理- 获取品牌下拉项
function getBrandList(data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/dictionary/getBrandList',
    method: 'post',
    data
  });
}

// 系统设置》客户管理- 保存客户信息
function saveCustomerInfo(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/customer/saveCustomerInfo',
    method: 'post',
    data: Data
  });
}

// 系统设置》客户管理- 客户信息变更确认
function settingCustomerDuration(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/customer/settingCustomerDuration',
    method: 'post',
    data: Data
  });
}

// 系统设置》客户管理- 客户信息禁用启用
function disableOrEnableCustomer(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/customer/disableOrEnableCustomer',
    method: 'post',
    data: Data
  });
}

// 系统设置》账号管理- 获取列表
function getCustomerAccountList(Data: {
  cusNo: string;
  cusType: string;
  startDate: string;
  endDate: string;
  userName: string;
  pageSize: any;
  pageNum: any;
}) {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/SitesVision-system/customer/getCustomerAccountList',
    method: 'post',
    data: Data
  });
}

// 系统设置》账户- 账户信息禁用启用
function disableOrEnableCustomerAccount(Data: { userId: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/customer/disableOrEnableCustomerAccount',
    method: 'post',
    data: Data
  });
}

// 系统设置》账户- 账户信息重置密码
function resetCusPassword(Data: { userId: number; newPwd: string }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/customer/resetCusPassword',
    method: 'post',
    data: Data
  });
}

// 城市洞察-》获取品牌数据
function getBrandCount(Data: { brands: string; provinceCode?: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/common/getBrandCount',
    method: 'post',
    data: Data
  });
}

// 商圈规划用-查询自有品牌
function getCusOwnBrandInfo(Data: { cusNo: string }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/customer/getCusOwnBrandInfo',
    method: 'post',
    data: Data
  });
}

// 图层工坊-群组下属图层排序结果保存
function setGroupLayerSort(Data: any[]) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/layer/setGroupLayerSort',
    method: 'post',
    data: Data
  });
}

// 获取指标列表
function getConfigIndicatorList(Data: {
  cusNo: string;
  param: string;
  pageSize: number;
  pageNum: number;
}) {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/SitesVision-system/businessRecommend/getConfigIndicatorList',
    method: 'post',
    data: Data
  });
}

// 获取指标项列表
function getIndicatorTreeList() {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/SitesVision-system/businessRecommend/getIndicatorTreeList',
    method: 'post'
  });
}

// 保存指标项目
function saveConfigIndicatorInfo(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/businessRecommend/saveConfigIndicatorInfo',
    method: 'post',
    data: Data
  });
}

// 删除指标配置
function delConfigIndicatorInfo(Data: { indicatorId: number }) {
  return http.request<ResponseResult<number>>({
    url: '/SitesVision-system/businessRecommend/delConfigIndicatorInfo',
    method: 'post',
    data: Data
  });
}

// 获取指标列表
function getConfigIndicatorListByBusiness(Data: {
  cusNo: string;
  businessData: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/businessRecommend/getConfigIndicatorListByBusiness',
    method: 'post',
    data: Data
  });
}

// 查找指标中各指标项的最大值
function calculationConfigIndicator(Data: {
  districtCode: string;
  indicatorId: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/businessRecommend/calculationConfigIndicator',
    method: 'post',
    data: Data
  });
}

// 指标项查找过滤geo数据
function calculationIndicatorInfo(Data: {
  districtCode: string;
  indicatorId: string;
  queryList: any[];
  segments: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/businessRecommend/calculationIndicatorInfo',
    method: 'post',
    data: Data
  });
}

// 获取客户模式信息
function getCusModeInfo(Data: { cusNo: string; modeCode: string }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/customer/getCusModeInfo',
    method: 'post',
    data: Data
  });
}

// 增加按钮操作日志记录
function addUserOperate(Data: {
  userId: string;
  userName: string;
  objectId: string;
  operateType: string;
  pageCode: string;
  pageName: string;
  cusNo: string;
}) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-system/user/addUserOperate',
    method: 'post',
    data: Data
  });
}

// 获取用户工具栏展示模式列表
function getUserOperateList(Data: {
  cusNo: string;
  param: string;
  pageSize: number;
  pageNum: number;
  isAdmin: number;
}) {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/SitesVision-system/user/getUserOperateList',
    method: 'post',
    data: Data
  });
}

// 获取门店品牌列表
function getBrandInfoList(Data: {
  param: string;
  pageSize: number;
  pageNum: number;
}) {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/SitesVision-mapdata/dictionary/getBrandInfoList',
    method: 'post',
    data: Data
  });
}

// 保存、编辑门店品牌信息
function saveBrandInfo(Data: any) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/dictionary/saveBrandInfo',
    method: 'post',
    data: Data
  });
}

// 删除门店品牌信息
function delBrandInfo(Data: { brandCode: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/dictionary/delBrandInfo',
    method: 'post',
    data: Data
  });
}

// 载入门店品牌信息
function loadBrandDataInfo(Data: { brandCode: number }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/dictionary/loadBrandDataInfo',
    method: 'post',
    data: Data
  });
}
// 获取品牌门店列表
function getBrandStoreList(Data: {
  brandCode: string;
  param: string;
  pageSize: number;
  pageNum: number;
}) {
  return http.request<
    ResponseResult<{ total: number; data: Array<Dictionary> }>
  >({
    url: '/SitesVision-mapdata/dictionary/getBrandStoreList',
    method: 'post',
    data: Data
  });
}
// 删除品牌门店列表
function delBrandStoreInfo(Data: { brandCode: string; dataId: string }) {
  return http.request<ResponseResult<any>>({
    url: '/SitesVision-mapdata/dictionary/delBrandStoreInfo',
    method: 'post',
    data: Data
  });
}

export {
  login,
  dataArea,
  addUser,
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
  delUserPlot,
  delSysLayer,
  getDistrictDataByCode,
  getBusinessDataByLocation,
  getPopulationDataByLocation,
  getCustomerList,
  getBrandList,
  saveCustomerInfo,
  settingCustomerDuration,
  disableOrEnableCustomer,
  getCustomerAccountList,
  disableOrEnableCustomerAccount,
  resetCusPassword,
  getBrandCount,
  getTrafficDataByLocation,
  getCompetitorDataByLocation,
  getCusOwnBrandInfo,
  setGroupLayerSort,
  getConfigIndicatorList,
  getIndicatorTreeList,
  saveConfigIndicatorInfo,
  delConfigIndicatorInfo,
  getAllProvinceAndCity,
  getConfigIndicatorListByBusiness,
  calculationConfigIndicator,
  calculationIndicatorInfo,
  saveAssociationPointInfo,
  getDataTypeList,
  delDataType,
  saveDataType,
  authLogin,
  getCusModeList,
  delCusMode,
  saveCusModeInfo,
  getCusModeInfo,
  getCusApiList,
  saveCusApiInfo,
  delCusApi,
  addUserOperate,
  getUserOperateList,
  getCategoryListByCode,
  getAllCategory,
  getBrandInfoList,
  saveBrandInfo,
  delBrandInfo,
  loadBrandDataInfo,
  getBrandStoreList,
  delBrandStoreInfo
};
