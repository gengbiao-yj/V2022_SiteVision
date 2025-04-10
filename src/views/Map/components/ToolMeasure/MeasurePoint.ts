import { LngLatLike, MapMouseEvent, Marker, MarkerOptions } from 'mapbox-gl';
import { map } from '@/views/Map/utils';

const MPMarkers = [] as Array<Marker>; // 历史测量点的marker集合 【marker】
const MPTooltipEl = document.createElement('div');
MPTooltipEl.innerText = '点击左键开始测量，右键结束测量';
MPTooltipEl.setAttribute('class', 'measure-line-result');
const MPTooltip = new Marker({
  element: MPTooltipEl,
  anchor: 'left',
  offset: [8, 0]
})
  .setLngLat([0, 0])
  .addTo(map.value); // 拖拽线指示标签

/**
 * 功能入口
 */
export const measurePoint = () => {
  // 单击鼠标左键增加测量点
  map.value.once('click', measurePointLeftClick);
  // 挪动鼠标时显示指示tag
  map.value.on('mousemove', measureMovePoint);
  // 单机鼠标右键重置测量
  map.value.once('contextmenu', measurePointRightClick);
};

// 点击标注
const measurePointLeftClick = (e: MapMouseEvent) => {
  let el: HTMLDivElement | null = document.createElement('div');
  const img = require('@/assets/img/map/dizhi.png');
  el.innerHTML = `
    <div style="display: flex; flex-flow: column; align-items: center">
      <img src="${img}">
      <div class="measure-line-close">经度：${e.lngLat.lng}，纬度：${e.lngLat.lat} X</div>
    </div>
  `;
  const option: MarkerOptions = {
    element: el,
    anchor: 'top',
    offset: [0, -34]
  };
  const marker = new Marker(option)
    .setLngLat([e.lngLat.lng, e.lngLat.lat])
    .addTo(map.value);

  // 绑定删除事件
  const index = MPMarkers.length;
  const delFunc = (event: Event) => {
    event.stopPropagation();
    const _marker = MPMarkers[index];
    _marker && _marker.remove();
    el?.removeEventListener('click', delFunc);
    el = null;
  };
  el.addEventListener('click', delFunc);
  MPMarkers.push(marker);
  measurePointRightClick();
};

// 右键重置标注
const measurePointRightClick = () => {
  map.value.setCursor('');
  map.value.off('mousemove', measureMovePoint);
  MPTooltip.setLngLat([0, 0]);
};

// 移动鼠标时显示指示tag
const measureMovePoint = (e: MapMouseEvent) => {
  const point: LngLatLike = [e.lngLat.lng, e.lngLat.lat];
  MPTooltipEl.innerText = '点击左键开始测量，右键结束测量';
  MPTooltip.setLngLat(point);
};

// 全部清除
export const clearAllMP = () => {
  MPMarkers.forEach(e => {
    e && e.getElement().click();
  });
};
