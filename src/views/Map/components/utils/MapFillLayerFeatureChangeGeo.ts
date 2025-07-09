// 面图层修改范围
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import { map, MapFlyTo } from '@/views/Map/utils';

let draw: MapboxDraw | null = null;
let _startCoordinates: any;
export const updatedCoordinates = ref<any>();

export const handleInitFillLayerChangeGeo = (coordinates: any, center: any) => {
  // 1. 参数校验
  if (!Array.isArray(coordinates) || coordinates.length <= 0) return;

  // 2. 清除旧实例
  if (draw) {
    map.value.removeControl(draw);
    draw = null;
  }

  _startCoordinates = coordinates;
  // 多边形图层逻辑
  if (!map.value) return;
  MapFlyTo(15, center);
  // 初始化 Draw 控件
  if (!draw) {
    draw = new MapboxDraw({
      displayControlsDefault: false,
      controls: {
        polygon: false,
        trash: true,
        point: true, // 允许顶点操作
        line_string: false // 允许边线操作
      },
      userProperties: true, // 保留自定义属性
      styles: [
        {
          id: 'gl-draw-polygon-fill-inactive',
          type: 'fill',
          paint: {
            'fill-color': '#ff8105',
            'fill-opacity': 0.1
          }
        },
        // 多边形边线样式
        {
          id: 'gl-draw-polygon-stroke-active',
          type: 'line',
          paint: {
            'line-color': '#ff8105', // 边线颜色（与填充色一致）
            'line-width': 3, // 边线宽度
            'line-dasharray': [2, 2] // 虚线样式（可选）
          }
        },
        // 顶点样式
        {
          id: 'gl-draw-polygon-point-active',
          type: 'circle',
          paint: {
            'circle-radius': 8,
            'circle-color': '#fbb03b',
            'circle-opacity': 1, // 不透明度设为1（完全可见）
            'circle-stroke-width': 3, // 边框宽度
            'circle-stroke-color': '#fff' // 边框颜色（白色）
          }
        }
      ]
    });
    map.value.addControl(draw, 'top-left');
  }

  // 将当前多边形加载到编辑模式
  const polygon = {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: _startCoordinates // 注意嵌套数组结构
    }
  };
  draw.deleteAll();
  // @ts-ignore
  draw.add(polygon);

  // 监听编辑完成事件
  map.value.on('draw.update', updatePolygon);
};

// 更新多边形坐标
const updatePolygon = () => {
  if (!draw || !map.value) return;

  const data = draw.getAll();
  if (data.features.length > 0) {
    if ('coordinates' in data.features[0].geometry) {
      // 更新表单数据（需要根据你的数据结构调整）
      updatedCoordinates.value = data.features[0].geometry.coordinates;
    }
  }
};

export const resetFillLayerChangeGeo = () => {
  if (draw && map.value) {
    draw.deleteAll();
    map.value.removeControl(draw); // 先移除控件
    draw = null;
  }
};
