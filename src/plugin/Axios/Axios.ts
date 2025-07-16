import axios, { AxiosRequestConfig } from 'axios';
import { ElMessage } from 'element-plus';
import { storage } from '@/utils/index';
import md5 from 'js-md5';
import qs from 'qs';
import router from '@/router';

const filterPath = ['/login', '/embedded'];

export default class Axios {
  private instance; // 实例
  constructor(config: AxiosRequestConfig) {
    this.instance = axios.create(config);
    this.interceptors();
  }

  /**
   * 请求动作
   * @param config 请求配置
   * <D> 泛型：定义接口返回数据 data 的类型格式
   */
  public async request<D>(config: AxiosRequestConfig) {
    return new Promise(async (resolve, reject) => {
      try {
        const response = await this.instance.request<D>(config);
        return resolve(response.data);
      } catch (error) {
        return reject(error);
      }
    }) as Promise<D>;
  }
  // 拦截器
  private interceptors() {
    this.interceptorsRequest();
    this.interceptorsResponse();
  }
  // 请求拦截器
  private interceptorsRequest() {
    this.instance.interceptors.request.use(
      (config: AxiosRequestConfig) => {
        const { value, status } = storage.getLocal('userInfo');
        const _fullPath = router.currentRoute.value.fullPath;
        if (status === 1) {
          config.headers!.token = value.token;
          config.headers!.timestamp = value.timestamp;
          config.headers!.time = new Date().getTime();
        } else if (!filterPath.includes(_fullPath)) {
          router.push('/login');
        }
        // url 参数加密
        const fullPath = window.location.hash.slice(1).toLowerCase();
        if (fullPath.indexOf('&sn=') > -1) {
          config.headers!['Source'] = `${fullPath}`;
        } else {
          const URL_SN = md5(`${fullPath}53eax`);
          config.headers!['Source'] = `${fullPath}&sn=${URL_SN}`;
        }

        // api 请求加密
        if ('params' in config && config.params) {
          config.params.time = Date.now();
        } else {
          config.params = {
            time: Date.now()
          };
        }
        const time = config.params.time;
        const API_URL = `${config.url}?${qs.stringify({
          ...config.params,
          time: time + '53eax'
        })}`;
        const API_SN = md5(decodeURI(API_URL));
        config.params.sn = API_SN;

        return config;
      },
      error => {
        return Promise.reject(error);
      }
    );
  }
  // 响应拦截器
  private interceptorsResponse() {
    this.instance.interceptors.response.use(
      response => {
        return response;
      },
      error => {
        const {
          response: { status, data }
        } = error;
        switch (status) {
          case 401:
            ElMessage.warning(`后台错误码：401`);
            break;
          case 402:
            ElMessage.warning(`后台错误码：402`);
            break;
          case 403:
            ElMessage.warning(`后台错误码：404`);
            break;
          default:
            if (data?.message) ElMessage.error(data.message);
        }
        return Promise.reject(error);
      }
    );
  }
}
