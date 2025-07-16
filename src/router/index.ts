import { createRouter, createWebHashHistory, RouteRecordRaw } from 'vue-router';
import type { App } from 'vue';
import utilsRoutes from '@/router/utilsRoutes';
import businessRoutes from '@/router/businessRoutes';
import { storage } from '@/utils/index';
import { getUserAuthorities } from '@/apis/user';
import qs from 'qs';
import md5 from 'js-md5';

import NProgress from 'nprogress';
import 'nprogress/nprogress.css';

let checkAuth = false;
const getAuthority = async () => {
  const userInfo = storage.getLocal('userInfo');
  const { data, code } = await getUserAuthorities({
    userId: userInfo.value.userId
  });
  if (code === 200) {
    checkAuth = true;
    storage.setSession('authority', data);
    return data;
  }
};

/*  路由切换进度条配置
------------------------------------------------ */
NProgress.configure({
  easing: 'ease', // 动画方式
  speed: 200, // 递增进度条的速度
  showSpinner: false, // 是否显示加载 icon
  trickleSpeed: 100, // 自动递增间隔
  minimum: 0.3 // 初始化时的最小百分比
});

const routes: Array<RouteRecordRaw> = [...utilsRoutes, ...businessRoutes];

export const router = createRouter({
  history: createWebHashHistory(process.env.BASE_URL),
  routes
});

router.beforeEach((to, from, next) => {
  // 进度条开始
  NProgress.start();
  if (!('query' in to) || !to.query) {
    to.query = {
      timestamp: Date.now() + ''
    };
    const fullPath = `${to.path}?${qs.stringify(to.query)}`.toLowerCase();
    to.query.sn = md5(fullPath + '53eax');
  }
  // 登录验证
  if (to.meta.requireAuth) {
    // 登录返回的用户信息包含了 token
    if (
      (storage.getLocal('userInfo') &&
        !!storage.getLocal('isAutoLogin').value) ||
      (storage.getLocal('userInfo') && !!storage.getSession('isLogin').value)
    ) {
      if (to.meta.title) {
        // document.title = to.meta.title as string;
        document.title = '址见-智慧选址';
      }
      if (['/embedded', '/Login'].some(e => e === from.path)) {
        getAuthority().then(() => {
          next();
        });
      } else if (checkAuth) {
        next();
      } else {
        getAuthority().then(() => {
          next();
        });
      }
    } else {
      document.title = '址见-智慧选址';
      next('/Login');
    }
  } else {
    if (to.meta.title) {
      document.title = to.meta.title as string;
    }
    next();
  }
});

router.afterEach(() => {
  NProgress.done(); // 进度条结束
});

export default router;
export function setupRouter(app: App) {
  app.use(router);
}
