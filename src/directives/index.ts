import type { App, DirectiveBinding } from 'vue';
import { storage } from '@/utils';
import { addUserOperate } from '@/apis/user';

export function setupGlobalDirective(app: App) {
  //  页面级展示权限（用于菜单栏等涉及页面的显示隐藏）
  app.directive('pageAuth', (el, binding: DirectiveBinding<string>) => {
    const authority = storage.getSession('authority').value;
    const hasAuth =
      Array.isArray(authority) &&
      authority.some(e => e.pageCode === binding.value);
    // 直接移除 DOM 元素
    if (!hasAuth && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  });
  //  按钮级权限（用于页面内部按钮的展示隐藏）
  app.directive('btnAuth', (el, binding: DirectiveBinding<string[]>) => {
    if (Array.isArray(binding.value) && binding.value.length === 2) {
      const authority = storage.getSession('authority').value;
      const arg0 = binding.value[0] as string;
      const arg1 = binding.value[1] as string;
      const page = authority.find((e: any) => e.pageCode === arg0);
      const hasAuth =
        Array.isArray(authority) &&
        !!page &&
        Array.isArray(page.btnList) &&
        page.btnList.some((a: any) => a.actionCode === arg1);
      // 直接移除 DOM 元素
      if (!hasAuth && el.parentNode) {
        el.parentNode.removeChild(el);
      }
    } else {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }
  });
  //  元素旋转
  app.directive('rotate', (el, binding: DirectiveBinding<boolean>) => {
    el.style.transition = 'all ease-in-out 0.3s';
    if (binding.value === false) {
      el.style.transform = 'rotate(0deg)';
    } else if (binding.value === true) {
      el.style.transform = `rotate(${binding.arg}deg)`;
    }
    el = null;
  });

  //  元素旋转 X轴
  app.directive('rotateX', (el, binding: DirectiveBinding<boolean>) => {
    el.style.transition = 'all ease-in-out 0.3s';
    if (binding.value === false) {
      el.style.transform = 'rotateX(0deg)';
    } else if (binding.value === true) {
      el.style.transform = `rotateX(${binding.arg}deg)`;
    }
    el = null;
  });

  //  元素旋转 Y轴
  app.directive('rotateY', (el, binding: DirectiveBinding<boolean>) => {
    el.style.transition = 'all ease-in-out 0.3s';
    if (binding.value === false) {
      el.style.transform = 'rotateY(0deg)';
    } else if (binding.value === true) {
      el.style.transform = `rotateY(${binding.arg}deg)`;
    }
    el = null;
  });

  /**
   * 快元素高度折叠
   *  binding.arg [折叠后高度,展开后补充高度]
   */
  app.directive('collapseH', (el, binding: DirectiveBinding<boolean>) => {
    el.style.transition = 'all ease-in-out 0.3s';
    el.style.willChange = 'height';
    let closeH = 0;
    let openOffSetH = 0;
    if (Array.isArray(binding.arg) && binding.arg.length === 2) {
      closeH = binding.arg[0];
      openOffSetH = binding.arg[1];
    } else {
      el = null;
      return;
    }
    if (binding.value === false) {
      el.style.height = `${closeH}px`;
    } else if (binding.value === true) {
      el.style.height = el.scrollHeight + openOffSetH + 'px';
    }
    el = null;
  });

  /**
   * 快元素宽度折叠
   *  binding.arg [折叠后宽度,展开宽度,展开后补充宽度]
   */
  app.directive('collapseW', (el, binding: DirectiveBinding<boolean>) => {
    el.style.transition = 'all ease-in-out 0.3s';
    el.style.willChange = 'width';
    let closeW = 0;
    let openW = 0;
    let openOffSetW = 0;
    if (Array.isArray(binding.arg) && binding.arg.length === 3) {
      closeW = binding.arg[0];
      openW = binding.arg[1];
      openOffSetW = binding.arg[2];
    } else {
      el = null;
      return;
    }
    if (binding.value === false) {
      el.style.width = `${closeW}px`;
    } else if (binding.value === true) {
      el.style.width = openW + openOffSetW + 'px';
    }
    el = null;
  });

  /**
   * 操作按钮-日志记录
   */
  app.directive('logOperation', {
    beforeMount(el: HTMLElement, binding: DirectiveBinding) {
      // 将事件处理函数绑定到元素上
      // @ts-ignore
      el._logOperationHandler = async () => {
        try {
          const { type, pageCode, pageName, objectId } = binding.value;
          const userInfo = storage.getLocal('userInfo').value;

          const logData = {
            userId: userInfo?.userId,
            userName: userInfo?.userName,
            cusNo: userInfo?.cusNo,
            operateType: typeof type === 'function' ? type() : type,
            pageCode,
            pageName,
            objectId: typeof objectId === 'function' ? objectId() : objectId
          };

          await addUserOperate(logData);
        } catch (error) {
          console.error('操作日志记录失败:', error);
        }
      };
    },
    mounted(el: HTMLElement) {
      // @ts-ignore
      el.addEventListener('click', el._logOperationHandler);
    },
    unmounted(el: HTMLElement) {
      // @ts-ignore
      el.removeEventListener('click', el._logOperationHandler);
      // 清理自定义属性
      // @ts-ignore
      delete el._logOperationHandler;
    }
  });
}
