/* eslint-disable */
import mapboxgl, {
  LngLatLike,
  MapMouseEvent,
  Marker,
  MarkerOptions
} from 'mapbox-gl';
import { map } from '@/views/Map/utils';
import { getRegeo } from '@/apis/amap';

export const handleMarkPoint = () => {
  let _needPopup = false;
  let _showCleanTag = true;
  const markers = [] as Array<{ properties: any; marker: Marker }>; // 历史测量点的marker集合 【marker】
  const currentEditPoint = ref<{ properties: any; marker: Marker }>();
  const tooltipEl = document.createElement('div');
  tooltipEl.innerText = '点击左键开始，右键结束';
  tooltipEl.setAttribute('class', 'measure-line-result');
  const tooltip = new Marker({
    element: tooltipEl,
    anchor: 'left',
    offset: [8, 0]
  })
    .setLngLat([0, 0])
    .addTo(map.value); // 拖拽线指示标签

  /**
   * 功能入口
   */
  const drawPoint = (needPopup = false, showCleanTag = true) => {
    _needPopup = needPopup;
    _showCleanTag = showCleanTag;
    // 单击鼠标左键增加测量点
    map.value.once('click', handleBeforeDrawPoint);
    // 挪动鼠标时显示指示tag
    map.value.on('mousemove', measureMovePoint);
    // 单机鼠标右键重置测量
    map.value.once('contextmenu', handleCancleDrawPoint);
  };

  // popup 关闭执行回调函数
  const popupCloseCallback = ref<() => void>();
  const handlePointPopupClose = (callback: () => void) => {
    popupCloseCallback.value = callback;
  };

  // 点位点击 回调函数
  const pointClickCallback = ref<() => void>();
  const handlePointClick = (callback: () => void) => {
    pointClickCallback.value = callback;
  };

  // 点击标注
  const handleBeforeDrawPoint = (e: MapMouseEvent) => {
    handleDrawPoint(e, {}, _needPopup, true, _showCleanTag);
  };
  const handleDrawPoint = (
    e: MapMouseEvent,
    properties: any = {},
    needPopup = false,
    needTogglePopup = true,
    showCleanTag = true
  ) => {
    _needPopup = needPopup;
    _showCleanTag = showCleanTag;
    const _properties = JSON.parse(JSON.stringify(properties));
    if (!_properties.styleJson) {
      _properties.styleJson = {
        svg: '#local-two-gm4neg8h',
        image: '',
        imageList: [],
        color: '#0066ff', // 图标用svg展示时适用
        size: 24,
        showLngLat: true
      };
    }

    let el: HTMLDivElement | null = document.createElement('div');
    // 删除事件
    const index = markers.length;
    const delFunc = (event: Event) => {
      event.stopPropagation();
      const _marker = markers[index].marker;
      // 先移除 Popup 事件监听
      if (_needPopup) {
        const popup = _marker.getPopup();
        if (popup) {
          popupCloseCallback.value &&
            popup.off('close', popupCloseCallback.value); // 取消事件绑定
          popup.remove(); // 手动移除 Popup
        }
      }
      _marker && _marker.remove();
      el?.querySelector('span')?.removeEventListener('click', delFunc);
      el?.removeEventListener('click', handleGetCurrentMarker);
      el = null;
    };
    el.innerHTML = `
    <div style="display: flex; flex-flow: column; align-items: center">
      <img 
        src="${_properties.styleJson.image}" 
        style="
          display: ${_properties.styleJson.image ? '' : 'none'};
          width: ${_properties.styleJson.size + 'px'};
        "
      >
      <svg 
        class="icon" 
        aria-hidden="true" 
        style="
          width: ${_properties.styleJson.size + 'px'}; 
          height: ${_properties.styleJson.size + 'px'}; 
          display: ${_properties.styleJson.svg ? '' : 'none'};
          color: ${_properties.styleJson.color}
        "
      >
        <use href="${_properties.styleJson.svg}"></use>
      </svg>
      <div 
        class="measure-line-close lnglat-container" 
        style="display: ${_properties.styleJson.showLngLat ? '' : 'none'}"
      >
        经度：${e.lngLat.lng}，纬度：${e.lngLat.lat} 
        <label style="margin-left: 5px;line-height: 8px; cursor: pointer">
          <svg class="icon svg-15" aria-hidden="true" style="color: #5e5e60"><use href="#copy-one"></use></svg>
        </label>
        <span style="margin-left: 5px;line-height: 8px;display: ${
          _showCleanTag ? 'block' : 'none'
        }">
          <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#clear-gnkeo1f3"></use></svg>
        </span>
      </div>
    </div>
    `;
    // 切换编辑中 marker 信息
    const handleGetCurrentMarker = () => {
      currentEditPoint.value = markers[index];
      pointClickCallback.value && pointClickCallback.value();
    };
    // 复制经纬度
    const handleCopyLngLat = (event: Event) => {
      event.stopPropagation();
      const lngLatText = `经度：${e.lngLat.lng}，纬度：${e.lngLat.lat}`;

      // 使用现代 Clipboard API
      navigator.clipboard
        .writeText(lngLatText)
        .then(() => {
          ElMessage.success('复制成功！');
          // 可以添加提示效果
        })
        .catch(err => {
          // 降级方案
          const textArea = document.createElement('textarea');
          textArea.value = lngLatText;
          document.body.appendChild(textArea);
          textArea.select();
          document.execCommand('copy');
          document.body.removeChild(textArea);
          ElMessage.success('复制成功！');
        });
    };
    // 绑定事件
    el.querySelector('span')?.addEventListener('click', delFunc);
    el.querySelector('label')?.addEventListener('click', handleCopyLngLat);
    el.addEventListener('click', handleGetCurrentMarker);
    // 创建 marker
    const option: MarkerOptions = {
      element: el,
      anchor: 'top',
      offset: [0, -34]
    };
    const marker = new Marker(option)
      .setLngLat([e.lngLat.lng, e.lngLat.lat])
      .addTo(map.value);

    // 创建 popup
    if (_needPopup) {
      const popup = new mapboxgl.Popup({ offset: 50 });
      marker.setPopup(popup);
      popupCloseCallback.value &&
        popup.on('close', popupCloseCallback.value as any);
    }

    currentEditPoint.value = {
      properties: {
        longitude: e.lngLat.lng,
        latitude: e.lngLat.lat,
        ..._properties
      },
      marker
    };
    markers.push(currentEditPoint.value);
    needTogglePopup && marker.togglePopup();
    handleCancleDrawPoint();
    getRegeo(`${e.lngLat.lng},${e.lngLat.lat}`).then((res: any) => {
      if (res.status === '1') {
        window.parent.postMessage(
          {
            origin: 'SitesVision',
            type: 'point',
            lngLat: [e.lngLat.lng, e.lngLat.lat],
            address: res.regeocode.formatted_address,
            province: res.regeocode.addressComponent.province,
            city: res.regeocode.addressComponent.city,
            citycode: res.regeocode.addressComponent.citycode,
            district: res.regeocode.addressComponent.district,
            adcode: res.regeocode.addressComponent.adcode
          },
          '*'
        );
      }
    });
  };

  // 右键重置标注
  const handleCancleDrawPoint = () => {
    map.value.setCursor('');
    map.value.off('mousemove', measureMovePoint);
    map.value.off('click', handleBeforeDrawPoint);
    tooltip && tooltip.setLngLat([0, 0]);
  };

  // 移动鼠标时显示指示tag
  const measureMovePoint = (e: MapMouseEvent) => {
    const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
    tooltipEl.innerText = '点击左键开始，右键结束';
    tooltip.setLngLat(point);
  };

  // 全部清除
  const clearAllPoint = () => {
    markers.forEach(e => {
      e.marker && e.marker.getElement().querySelector('span')?.click();
    });
  };

  return {
    drawPoint,
    clearAllPoint,
    currentEditPoint,
    handlePointPopupClose,
    handlePointClick,
    handleDrawPoint,
    handleCancleDrawPoint
  };
};
