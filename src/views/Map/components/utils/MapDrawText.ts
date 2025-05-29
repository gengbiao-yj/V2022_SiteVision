/* eslint-disable */
import mapboxgl, {
  LngLatLike,
  MapMouseEvent,
  Marker,
  MarkerOptions
} from 'mapbox-gl';
import { map } from '@/views/Map/utils';

export const handleMarkText = () => {
  let _needPopup = false;
  let _showCleanTag = true;
  const markers = [] as Array<{ properties: any; marker: Marker }>; // 历史测量点的marker集合 【marker】
  const currentEditText = ref<{ properties: any; marker: Marker }>();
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
  const drawText = (needPopup = false, showCleanTag = true) => {
    _needPopup = needPopup;
    _showCleanTag = showCleanTag;
    // 单击鼠标左键增加测量点
    map.value.once('click', handleBeforeDrawText);
    // 挪动鼠标时显示指示tag
    map.value.on('mousemove', measureMoveText);
    // 单机鼠标右键重置测量
    map.value.once('contextmenu', handleCancelDrawText);
  };

  // popup 关闭执行回调函数
  const popupCloseCallback = ref<() => void>();
  const handleTextPopupClose = (callback: () => void) => {
    popupCloseCallback.value = callback;
  };

  // 点位点击 回调函数
  const textClickCallback = ref<() => void>();
  const handleTextClick = (callback: () => void) => {
    textClickCallback.value = callback;
  };

  // 开始点击标注
  const handleBeforeDrawText = (e: MapMouseEvent) => {
    handleDrawText(e, {}, _needPopup, true, _showCleanTag);
  };
  const handleDrawText = (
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
        color: '#0066ff', // 字体颜色
        size: 20, // 字体大小
        fontWeight: 'normal', // 字体加粗 500、600
        fontStyle: 'normal', // 字体倾斜 'italic'、'oblique'、'normal'
        textAlign: 'center', // 文字对齐方式 'left'、'center'、'right'
        text: '文字信息', // 文字内容
        backgroundColor: '#fff', // 背景颜色
        backgroundWidth: 120, // 背景宽度
        backgroundHeight: 24 // 背景高度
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
      el?.querySelector('.close-btn')?.removeEventListener('click', delFunc);
      el?.removeEventListener('click', handleGetCurrentMarker);
      el = null;
    };
    el.innerHTML = `
      <div 
        class="text-container" 
        style="
          position: relative; 
          border-radius: 5px; 
          text-align: ${_properties.styleJson.textAlign};
          background-color: ${_properties.styleJson.backgroundColor};
          width: ${_properties.styleJson.backgroundWidth}px;
          height: ${_properties.styleJson.backgroundHeight}px;
          line-height: ${_properties.styleJson.backgroundHeight + 'px'};
          font-weight: ${_properties.styleJson.fontWeight};
          font-style: ${_properties.styleJson.fontStyle};
          color: ${_properties.styleJson.color};
          font-size: ${_properties.styleJson.size}px;
        "
      >
        <span class="text-content">${_properties.styleJson.text}</span>
        <div class="close-btn" style="position: absolute; top: 0; right: 5px; height: 20px; line-height: 20px; display: ${
          _showCleanTag ? 'block' : 'none'
        }">
          <svg class="icon svg-15" aria-hidden="true" style="color: red"><use href="#clear-gnkeo1f3"></use></svg>
        </div>
      </div>
    `;
    // 切换编辑中 marker 信息
    const handleGetCurrentMarker = () => {
      currentEditText.value = markers[index];
      textClickCallback.value && textClickCallback.value();
    };
    // 绑定事件
    el.querySelector('.close-btn')?.addEventListener('click', delFunc);
    el.addEventListener('click', handleGetCurrentMarker);
    // 创建 marker
    const option: MarkerOptions = {
      element: el,
      anchor: 'top',
      offset: [0, 0]
    };
    const marker = new Marker(option)
      .setLngLat([e.lngLat.lng, e.lngLat.lat])
      .addTo(map.value);

    // 创建 popup
    if (_needPopup) {
      const popup = new mapboxgl.Popup({ offset: 15 });
      marker.setPopup(popup);
      popupCloseCallback.value &&
        popup.on('close', popupCloseCallback.value as any);
    }
    currentEditText.value = {
      properties: {
        longitude: e.lngLat.lng,
        latitude: e.lngLat.lat,
        ..._properties
      },
      marker
    };
    markers.push(currentEditText.value);
    needTogglePopup && marker.togglePopup();
    handleCancelDrawText();
  };

  // 右键重置标注
  const handleCancelDrawText = () => {
    map.value.setCursor('');
    map.value.off('click', handleBeforeDrawText);
    map.value.off('mousemove', measureMoveText);
    tooltip && tooltip.setLngLat([0, 0]);
  };

  // 移动鼠标时显示指示tag
  const measureMoveText = (e: MapMouseEvent) => {
    const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
    tooltipEl.innerText = '点击左键开始，右键结束';
    tooltip.setLngLat(point);
  };

  // 全部清除
  const clearAllText = () => {
    markers.forEach(e => {
      if (e.marker) {
        const closeEl = e.marker
          .getElement()
          .querySelector('.close-btn') as any;
        closeEl && closeEl.click();
      }
    });
  };

  return {
    drawText,
    handleCancelDrawText,
    clearAllText,
    currentEditText,
    handleTextPopupClose,
    handleTextClick,
    handleDrawText
  };
};
