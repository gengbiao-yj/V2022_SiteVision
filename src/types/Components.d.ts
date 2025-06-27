/**
 * 业务组件涉及类型的集合
 */

/*  components 》 businessSelf 》 headerMenu
------------------------------------------------ */
declare interface MenuItem {
  label: string;
  value?: string;
  path?: string;
}

declare interface POIItem {
  name: string;
  title: string;
  items: Array<MenuItem>;
}

declare interface SystemSetType {
  primaryColor: string; // 当前主题色
  darkHeaderColor: string; // 网页 header 深色背景
  historyPrimaryCol: Array<string>; // 历史主题色, max: 5
  layoutType: 'UpDown' | 'LeftRight' | 'EasyMap'; // 导航栏布局
  primaryAside: boolean; // 侧边导航栏主题色
  primaryHeader: boolean; // 顶部导航栏主题色
  language: 'zhCn' | 'en'; // 当前系统语言
  languageIcons: Array<'#zhCn' | '#en'>; // 语言设置 icon 图标
}

declare interface TabsItem {
  title: string;
  name: string;
  path: string;
}

declare interface IndicatorAdvanceFilterItem {
  field: string;
  operator: '=' | '>' | '<' | '>=' | '<=' | '';
  value: number;
  connectionMethod: string;
  groupCode: number;
  max?: number;
  total?: number;
  configIndicator?: number;
}
