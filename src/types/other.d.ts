/**
 * 未分类的 TS 类型集合
 */

/*  事件总线名称
------------------------------------------------ */
declare const names = [
  'menuCollapse', // menu 菜单折叠状态
  'leftRightWidth800', // 左右布局，浏览器宽度800px判定
  'leftRightWidth700', // 左右布局，浏览器宽度700px判定
  'layerFeaturesItemDel', // 图层数据删除成功
  'getSwUserInfo', // 获取sw-render 用户登录信息
  'findPointLayerItem' // 外部系统传入数据，跳转到指定点位图层坐标并展示图标
] as const;
declare type eventBusName = typeof names[number];

/*  storage 封装浏览器存储涉及的类型集合
------------------------------------------------ */
// storage 键值集合
declare const storageKey = [
  'userInfo', // 用户信息
  'currentPosition', // 当前位置信息
  'systemSetting', // 系统设置参数
  'routerTabs', // 导航标签页
  'baseUrl', // BASE_URL
  'screenshotLst', // 截图暂存列表
  'isAutoLogin', // 是否自动登录
  'authority', // 权限数据
  'isLogin', // 权限数据
  'embeddedDisplayMode', // 嵌入时显示模式
  'pendingEvent' // 外部系统传入数据,持久化事件数据
] as const;
declare type StorageKeyType = typeof storageKey[number];

// session 值类型
declare interface SessionStorageValue {
  value: any;
}

// local 值类型
declare interface LocalStorageValue {
  value: any;
  expirationT: number;
}

// local 提取函数，返回值类型
declare interface GetLocalStorage<T = any> {
  value: T;
  msg: string;
  status: 0 | 1;
}

// 地图截图存储格式
declare interface SavingScreenshot {
  url: string;
  id: string;
  name: string;
}

/*  util 方法中使用的类型
------------------------------------------------ */
// 转rgb颜色
declare interface rgbType {
  r: number;
  b: number;
  g: number;
}

/*  DOM ref
------------------------------------------------ */
declare interface _HTMLDivElement {
  value: HTMLDivElement;
}

declare interface _SVGElement {
  value: SVGElement;
}

/*  其他类型
------------------------------------------------ */
// 字典项
declare interface DictionaryItem {
  cusNo: string;
  def1: string;
  dictCode: string;
  id: number;
  isPt: number;
  logo: string;
  joinCode: string;
  joinCodeName: string;
  multipartFile: null;
  remark: string;
  reportID: null;
  selected: null;
  status: 0 | 1;
  statusName: string;
  sortNo: number;
  typeCode: string;
  typeEnName: string;
  typeName: string;
  type_EnName: string;
  type_ID: number;
  type_Name: string;
}

// 权限项
declare interface PermissionItem {
  actionCode: string;
  actionName: string;
  btnList: Array<{
    actionCode: string;
    actionName: string;
    btnList: null;
    childList: null;
    id: number;
    pageCode: string;
    pageName: string;
    parentPageCode: string;
  }>;
  childList: null;
  id: number;
  pageCode: string;
  pageName: string;
  parentPageCode: string;
}
