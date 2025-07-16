/* eslint-disable */
import { DataCrypto, StorageUtils } from '@/utils/storage';
import { checkMail, checkPhone, checkNewPassword } from '@/utils/validator';
import {
  CoordinateTransform,
  calculateCenter,
  getArea,
  getLength,
  createGeoJSONCircle
} from '@/utils/map';
import { addUserOperate } from '@/apis/user';

const cryptoData = new DataCrypto();
const storage = new StorageUtils();

/**
 * 判断数据类型
 * @author GengBiao
 */
export class JudgeDataType {
  private types = [
    'Null',
    'Undefined',
    'Object',
    'Array',
    'String',
    'Number',
    'Boolean',
    'Function',
    'RegExp'
  ] as const;
  private getType(o: any) {
    const str = Object.prototype.toString.call(o);
    return str.match(/\[object (.*?)\]/)![1].toLocaleLowerCase();
  }
  public judgeType(o: any, type: typeof this.types[number]) {
    return type.toLowerCase() === this.getType(o);
  }
}
const dataType = new JudgeDataType();

/**
 * 颜色转换
 * @author GengBiao
 * @param color
 * @param type
 */
function colorTransition(color: string, type: 'rgb' | '#x6' | '#x3') {
  function toRGB(): rgbType {
    color = color.trim();
    if (color.indexOf('#') !== -1 && color.length === 7) {
      return {
        r: parseInt(color.slice(1, 3), 16),
        g: parseInt(color.slice(3, 5), 16),
        b: parseInt(color.slice(5), 16)
      };
    } else if (color.indexOf('#') !== -1 && color.length === 4) {
      return {
        r: parseInt(color.charAt(1) + color.charAt(1), 16),
        g: parseInt(color.charAt(2) + color.charAt(2), 16),
        b: parseInt(color.charAt(3) + color.charAt(3), 16)
      };
    } else {
      return { r: 0, g: 0, b: 0 };
    }
  }
  if (type === 'rgb') return toRGB();
}

/**
 * 防抖函数
 * @author GengBiao
 * @param fn 回调函数
 * @param delay 延时时间，单位ms
 */
function debounce(fn: Function, delay = 100) {
  let timer: number | null;
  return (...args: any) => {
    if (timer) {
      clearTimeout(timer);
    }
    timer = window.setTimeout(() => {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      fn.apply(this, args);
      timer = null;
    }, delay);
  };
}

/**
 * 节流函数
 * @author GengBiao
 * @param fn 回调函数
 * @param delay 延时时间，单位ms
 */
function throttle(fn: Function, delay = 100) {
  let timer: number | null;
  return (...args: any) => {
    if (timer) {
      return;
    }
    timer = window.setTimeout(() => {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      fn.apply(this, args);
      timer = null;
    }, delay);
  };
}

/**
 * 获取当前时间
 * @author GengBiao
 */
function getNewDate() {
  const d = new Date();
  const year = d.getFullYear();
  const month = d.getMonth() - 0 + 1;
  const date = d.getDate();
  const hour = d.getHours();
  const min = d.getMinutes();
  const sec = d.getSeconds();
  return `${year}-${month}-${date}T${hour}:${min}:${sec}`;
}

/**
 * url string 转 blob数据
 * @param dataurl
 */
function dataURLToBlob(dataurl: string) {
  // 图片转格式
  const arr = dataurl.split(',');
  const mime = arr[0].match(/:(.*?);/) as Array<string>;
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], {
    type: mime[1]
  });
}

// 获取字典对应字符串
function getDictLabel(
  dict: any,
  code: string,
  codeKey: string,
  labelKey: string
) {
  const dictValue = dict.find((item: any) => item[codeKey] === code);
  return dictValue ? dictValue[labelKey] : '';
}

// 判断是否处于iframe内嵌页面里
const isIframe = () => {
  try {
    return window.self !== window.top;
  } catch (e) {
    return true;
  }
};

/**
 * 生成相近色系的渐变色带 (自动识别输入格式，统一输出RGB)
 * @param {string} color - 基础色(HEX或RGB格式)
 * @param {number} steps - 色阶数量
 * @param {object} [options] - 可选配置
 * @param {number} [options.hueRange=30] - 色相变化范围(0-360)
 * @param {number} [options.satChange=0.2] - 饱和度变化幅度(0-1)
 * @param {number} [options.lumChange=0.15] - 亮度变化幅度(0-1)
 * @param {number} [options.alphaRange=[1,1]] - 新增透明度范围参数 [start, end]
 * @returns {string[]} RGB颜色数组，格式如 ["rgb(255,0,0)", ...]
 */
const generateColorBand = (
  color: string,
  steps: number,
  options: {
    hueRange: number;
    satChange: number;
    lumChange: number;
    alphaRange: [number, number];
  } = {
    hueRange: 30,
    satChange: 0.2,
    lumChange: 0.15,
    alphaRange: [1, 1] // 默认不透明
  }
) => {
  // 统一先转换为HSL
  const baseHsl = anyToHsl(color);
  const [h, s, l] = baseHsl;

  const {
    hueRange = 30,
    satChange = 0.2,
    lumChange = 0.15,
    alphaRange = [1, 1]
  } = options;

  // 色系类型识别
  const colorType =
    h >= 0 && h <= 60
      ? 'warm' // 红橙黄
      : h >= 180 && h <= 250
      ? 'tech' // 科技蓝绿
      : h >= 200 && h <= 280
      ? 'cool' // 蓝紫
      : 'neutral'; // 其他

  const colors = [];
  for (let i = 0; i < steps; i++) {
    const ratio = i / (steps - 1);
    // 计算当前透明度（线性渐变）
    const currentAlpha =
      alphaRange[1] - ratio * (alphaRange[1] - alphaRange[0]);
    const currentAlpha2 =
      alphaRange[0] + ratio * (alphaRange[1] - alphaRange[0]);

    let currentHue = (h + ratio * hueRange - hueRange / 2 + 360) % 360;
    let currentSat = s + satChange * (ratio - 0.5);
    let currentLum = l + lumChange * (ratio - 0.5);

    // 针对不同色系特殊处理
    switch (colorType) {
      case 'cool':
        // 蓝紫色系：亮度从高到低，色相蓝→紫
        currentHue = (200 + ratio * 80) % 360;
        currentLum = 0.9 - ratio * 0.65;
        currentSat = s + 0.3 * Math.sin(ratio * Math.PI);
        break;

      case 'tech':
        // 科技蓝绿：较小色相变化，高饱和
        currentHue = (180 + ratio * 70) % 360;
        currentLum = 0.85 - ratio * 0.5;
        currentSat = Math.min(0.9, s + 0.4 * ratio);
        break;

      case 'warm':
        // 红橙黄：前段增强区分度
        if (steps >= 5) {
          currentHue =
            (h + Math.pow(ratio, 0.6) * hueRange - hueRange / 2) % 360;
          currentSat = s + satChange * (1.5 - ratio) * (ratio - 0.3);
          currentLum = l + lumChange * (1.3 - ratio / 2) * (ratio - 0.2);
        }
        break;
    }

    // 约束值范围
    currentHue =
      colorType === 'cool'
        ? Math.max(200, Math.min(280, currentHue))
        : colorType === 'tech'
        ? Math.max(170, Math.min(250, currentHue))
        : currentHue;
    currentSat = Math.min(0.95, Math.max(0.2, currentSat));
    currentLum = Math.min(0.95, Math.max(0.2, currentLum));

    const rgb = hslToRgb(currentHue, currentSat, currentLum);
    colors.push(
      rgb
        .replace(
          ')',
          `, ${
            ['cool', 'tech'].includes(colorType)
              ? currentAlpha2.toFixed(2) + ')'
              : currentAlpha.toFixed(2) + ')'
          }`
        )
        .replace('rgb', 'rgba')
    );
  }

  // 只有蓝紫和科技系需要反转顺序
  return ['cool', 'tech'].includes(colorType) ? colors : colors.reverse();
};

// 自动识别HEX或RGB并转为HSL
const anyToHsl = (color: string) => {
  if (color.startsWith('#')) {
    return hexToHsl(color);
  } else if (color.startsWith('rgb(')) {
    return rgbToHsl(color);
  }
  throw new Error(
    'Invalid color format. Use HEX (#RRGGBB) or RGB (rgb(R,G,B))'
  );
};

// HEX转HSL
const hexToHsl = (hex: any) => {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return rgbToHslValues(r, g, b);
};

// RGB字符串转HSL
const rgbToHsl = (rgb: any) => {
  const match = rgb.match(/\d+/g);
  if (!match || match.length < 3) throw new Error('Invalid RGB format');
  const [r, g, b] = match.map((v: string) => parseInt(v) / 255);
  return rgbToHslValues(r, g, b);
};

// RGB数值转HSL
const rgbToHslValues = (r: number, g: number, b: number) => {
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);

  let s,
    h = 0,
    l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h * 360, s, l];
};

// HSL转RGB (输出字符串)
const hslToRgb = (h: number, s: number, l: number) => {
  h /= 360;
  let r, g, b;

  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(
    b * 255
  )})`;
};

/**
 * 记录操作日志
 * @param operateType 操作类型
 * @param pageCode 页面编码
 * @param pageName 页面名称
 * @param objectId 操作对象ID
 */
const logOperation = (
  operateType: string,
  pageCode: string,
  pageName: string,
  objectId: string | number
) => {
  const userInfo = storage.getLocal('userInfo').value;
  const logData: any = {
    userId: userInfo?.userId,
    userName: userInfo?.userName,
    cusNo: userInfo?.cusNo,
    operateType,
    pageCode,
    pageName,
    objectId
  };
  addUserOperate(logData);
};

export {
  dataType,
  cryptoData,
  storage,
  colorTransition,
  checkMail,
  checkPhone,
  checkNewPassword,
  debounce,
  throttle,
  getNewDate,
  dataURLToBlob,
  CoordinateTransform,
  calculateCenter,
  getArea,
  getLength,
  createGeoJSONCircle,
  getDictLabel,
  isIframe,
  generateColorBand,
  logOperation
};
