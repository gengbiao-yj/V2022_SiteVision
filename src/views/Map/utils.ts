import { ref, Ref, onMounted } from 'vue';
import mapboxgl, { AnyLayer, Map, Marker } from 'mapbox-gl';
import { basicStore } from '@/pinia';
import { AMAP } from '@/plugin/Axios/config';
import { amapIP } from '@/apis/amap';
import { storage, throttle } from '@/utils';
import { getAmapTypeList } from '@/apis/user';
import type {
  MapWheelEvent,
  MapMouseEvent,
  LngLat,
  AnySourceData,
  LinePaint,
  CirclePaint,
  GeoJSONSource,
  FillPaint,
  SymbolPaint
} from 'mapbox-gl';
import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  Geometry,
  Position
} from 'geojson';
import type { ElTree } from 'element-plus';

/**
 * 继承 MapBox 的 Map 类，并增加封装方法
 */
class IMap extends Map {
  // 设置鼠标样式
  public setCursor(type: CSSStyleDeclaration['cursor']) {
    this.getCanvas().style.cursor = type;
  }
}

/*  变量
------------------------------------------------ */
const mapContainer = ref() as Ref<HTMLDivElement>; // 地图容器
export const map = ref() as Ref<IMap>; // 地图实例
export const initZoom = 11.0; // 初始缩放等级
export const minZoom = 3.0;
export const maxZoom = 17.0;
export const maxZoomCorrection = 17.4;
export const mapLoadHandleFnc = [] as Array<Function>;
export let layerCollection: { [key: string]: CreateImgMarkerLayer } = {}; // 图层实例合集
export const layerVectorCollection: { [key: string]: any } = {}; // 图层实例合集
export const layerInfoDrawer = ref<boolean>(false); // 图层fea信息展示抽屉
export const layerInfoFeature = ref<any>({ properties: { type: 0 } }); // 图层fea信息数据
export const MPLayerInfoDrawer = ref<boolean>(false); // 标记图层fea信息录入抽屉
export const ReportLayerInfoDrawer = ref<boolean>(false); // 报告图层fea信息录入抽屉
export const filterTreeRef = ref<InstanceType<typeof ElTree>>(); // 图例筛选 tree 实例
export const rasterSource = ref<
  {
    id: number;
    mapName: string;
    mapCode: string;
    mapUrl: string;
    isDefault: 0 | 1;
  }[]
>([]);

/**
 * 高德 IP 定位获取浏览器环境所在地址定位
 * @author GengBiao
 * @constructor
 */
const IPPosition = async () => {
  try {
    const data = await amapIP();
    const rectangle = data.rectangle.split(';');
    const diagonal1 = rectangle[0].split(',');
    const diagonal2 = rectangle[1].split(',');
    data.centerLngLat = {
      lng: (parseFloat(diagonal1[0]) + parseFloat(diagonal2[0])) / 2,
      lat: (parseFloat(diagonal1[1]) + parseFloat(diagonal2[1])) / 2
    };
    basicStore.setLoactionData(data);
  } catch (error) {
    console.log(error);
  }
};

/**
 * 获取底图（矢量+路网+标注、卫星、灰色）
 * @author GengBiao
 */
const getRasterSource = async () => {
  const { code, data } = await getAmapTypeList({
    userId: storage.getLocal('userInfo').value.userId || 1
  });
  if (code === 200) {
    rasterSource.value = data.map((item: any) => {
      item.roadSwitch = true;
      return item;
    });
  }
};

/**
 * 增加地图控件：比例尺
 * @author GengBiao
 * @param map
 */
const createScale = (map: Map) => {
  const scale = new mapboxgl.ScaleControl({
    maxWidth: 100,
    unit: 'metric'
  });
  map.addControl(scale);
};

/**
 * 增加地图控件：缩放按钮控件
 * @author GengBiao
 * @param map
 *
 * note: 取消地图自带控件，改为自定义组件
 */
/*const createNav = (map: Map) => {
  const nav = new mapboxgl.NavigationControl({
    showCompass: false
  });
  map.addControl(nav, 'bottom-right');
};*/

/**
 * 增加地图控件：缩放级别显示
 * @author GengBiao
 * @param map
 */
class ZoomControl {
  _map: Map | undefined;
  _container: HTMLDivElement;
  constructor(m: Map, h: HTMLDivElement) {
    this._map = m;
    this._container = h;
  }
  onAdd(map: Map) {
    this._map = map;
    this._container.className = 'mapboxgl-ctrl mapboxgl-ctrl-zoom';
    this._container.textContent = `缩放级别:${initZoom}`;
    return this._container;
  }

  onRemove() {
    if (this._container.parentNode) {
      this._container.parentNode.removeChild(this._container);
    }
    this._map = undefined;
  }
}
const createZoom = (map: Map) => {
  map.addControl(
    new ZoomControl(map, document.createElement('div')),
    'bottom-right'
  );
};

/**
 * 绑定地图滚轮事件
 * @author GengBiao
 * @param map
 */
export const startZoom = ref(initZoom);
const mapOnWheel = (map: Map) => {
  map.on(
    'wheel',
    throttle((event: MapWheelEvent) => {
      /**
       * BUG:地图缩放等级为小数时，高德自带标注模糊
       * 解决:这里强行设置zoom为整数,利用 flyTo() 模拟地图缩放
       */
      const wheelDelta: number = event.originalEvent.deltaY;
      const latlng = map.getCenter();
      function mapFly(center: LngLat) {
        map.flyTo({
          center,
          zoom: startZoom.value,
          speed: 0.8
        });
      }
      if (wheelDelta > 0) {
        // 缩小处理
        startZoom.value = Math.floor(startZoom.value - 1);
        if (startZoom.value <= minZoom) startZoom.value = minZoom;
        mapFly(latlng);
      } else if (wheelDelta < 0) {
        // 放大处理
        startZoom.value = startZoom.value + 1;
        if (startZoom.value >= maxZoomCorrection) {
          startZoom.value = maxZoomCorrection;
        }
        mapFly(mouseCurrentLatlng);
      }

      document.getElementsByClassName('mapboxgl-ctrl-zoom')[0].innerHTML =
        '缩放级别:' + startZoom.value;
    }, 50)
  );
};

export const resetStartZoom = () => {
  startZoom.value = initZoom;
  document.getElementsByClassName('mapboxgl-ctrl-zoom')[0].innerHTML =
    '缩放级别:' + startZoom.value;
};

/**
 * 绑定地图鼠标移动事件
 * @author GengBiao
 * @param map
 */
let mouseCurrentLatlng: LngLat;
const mapOnMouseMove = (map: Map) => {
  map.on('mousemove', (event: MapMouseEvent) => {
    mouseCurrentLatlng = event.lngLat;
  });
};

/**
 * 初始化地图
 * @constructor
 */
export function UseInitMap() {
  const _mapContainer = mapContainer; // 地图容器
  const _map = map; // 地图实例
  startZoom.value = initZoom;
  // 初始化地图
  onMounted(async () => {
    layerInfoDrawer.value = false;
    MPLayerInfoDrawer.value = false;
    await IPPosition();
    await getRasterSource();
    const AmapV3IP = basicStore.getLoactionData();
    const {
      centerLngLat: { lng, lat }
    } = AmapV3IP;
    mapboxgl.accessToken = AMAP.AMAP_ACCESSTOKEN;
    const _rasterSource = rasterSource.value.reduce((pre: any, cur) => {
      pre[cur.mapCode] = {
        type: 'raster',
        tiles: [cur.mapUrl],
        scheme: 'xyz',
        tileSize: 256
      };
      return pre;
    }, {});
    const _rasterLayer: AnyLayer[] = rasterSource.value.map(e => ({
      id: e.mapCode,
      type: 'raster',
      source: e.mapCode,
      layout: {
        visibility: e.isDefault === 1 ? 'visible' : 'none'
      }
    }));
    _map.value = new IMap({
      container: _mapContainer.value, // container ID
      style: {
        version: 8,
        name: 'Mapbox Streets',
        sources: _rasterSource,
        layers: _rasterLayer,
        glyphs: 'mapbox://fonts/mapbox/{fontstack}/{range}.pbf' // 添加 glyphs
      },
      center: [lng, lat], // starting position [lng, lat]
      zoom: initZoom, // starting zoom
      scrollZoom: false,
      minZoom: 3,
      maxZoom,
      maxBounds: new mapboxgl.LngLatBounds(
        [50.55988452620085, 1.957610757272292],
        [148.95624044533258, 58.95034432047234]
      ),
      doubleClickZoom: false, // 禁止双击缩放
      localIdeographFontFamily: "'Noto Sans', 'Noto Sans CJK SC', sans-serif", //字体
      preserveDrawingBuffer: true,
      dragRotate: false
    });
    createScale(_map.value);
    createZoom(_map.value);
    // createNav(_map.value);
    mapOnWheel(_map.value);
    mapOnMouseMove(_map.value);
    _map.value.once('load', () => {
      // 增加一个透明背景图层，所有多边形填充图层在这个图层下方，避免点位、线段图层被覆盖
      _map.value.addLayer({
        id: 'backgroundLayer',
        type: 'background',
        paint: {
          'background-color': 'rgba(255, 255, 255, 0)' // 背景层透明
        }
      });
      mapLoadHandleFnc.forEach(fnc => fnc());
    });
  });

  onBeforeUnmount(() => {
    mapLoadHandleFnc.length = 0;
    layerCollection = {};
  });

  return {
    mapContainer: _mapContainer,
    map: _map
  };
}

export function MapFlyTo(zoom: number, center: any) {
  map.value.flyTo({
    center: center,
    zoom: zoom
  });
  startZoom.value = zoom;
  document.getElementsByClassName('mapboxgl-ctrl-zoom')[0].innerHTML =
    '缩放级别:' + startZoom.value;
}

/*  封装图层
------------------------------------------------ */
/**
 * 图层封装公共方法
 */
class CreateLayer {
  protected key: string;
  protected paint: LinePaint | CirclePaint | FillPaint | SymbolPaint;
  protected beforeId: string | undefined;
  public features = [] as Feature<Geometry, GeoJsonProperties>[]; // Geo 数据池
  public marker = [] as Marker[]; // 标记
  public drawing = false; // 图层绘制中（线段、填充多边形）
  constructor(
    key: string,
    paint: LinePaint | CirclePaint | FillPaint | SymbolPaint,
    beforeId?: string
  ) {
    this.key = key;
    this.paint = paint;
    this.beforeId = beforeId;
  }
  // 移除图层
  public removeLayer() {
    this.clearAllFeature();
    if (map.value.getLayer(`${this.key}`)) {
      map.value.removeLayer(`${this.key}`);
    }
    if (map.value.getSource(`${this.key}`)) {
      map.value.removeSource(`${this.key}`);
    }
  }

  // 改变图层数据
  public changeFeatures() {
    const json: FeatureCollection<Geometry, GeoJsonProperties> = {
      type: 'FeatureCollection',
      features: this.features
    };
    const source = map.value.getSource(`${this.key}`) as GeoJSONSource;
    source.setData(json);
  }

  // 清空 Marker 标记
  public clearMarker() {
    this.marker.forEach(e => {
      !!e && e.remove();
    });
    this.marker = [];
  }

  // 改变单个feature数据
  public changeIndexFeature(
    index: number,
    coordinates: Position | Position[] | Position[][] | Position[][][]
  ) {
    const geometry = this.features[index].geometry as Geometry;
    if ('coordinates' in geometry) {
      geometry.coordinates = coordinates;
    }
    this.changeFeatures();
  }

  // 清除单个feature数据
  public clearIndexFeature(index: number) {
    // 清除数据
    const geometry = this.features[index].geometry as Geometry;
    if ('coordinates' in geometry) {
      geometry.coordinates.length = 0;
    }
    this.changeFeatures();
  }

  // 清除所有feature数据
  public clearAllFeature() {
    this.features.length = 0;
    this.changeFeatures();
  }

  // 创建source源
  protected createFeatureCollectionSource() {
    map.value.addSource(`${this.key}`, {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: this.features
      }
    } as AnySourceData);
  }
}

/**
 * 线段图层
 */
export class CreateLineLayer extends CreateLayer {
  constructor(key: string, paint: LinePaint, beforeId?: string) {
    super(key, paint, beforeId);
    this.createLayer();
  }

  // 创建图层
  public createLayer() {
    if (!map.value.getLayer(`${this.key}`)) {
      if (!map.value.getSource(`${this.key}`)) {
        const _paint = this.paint as LinePaint;
        this.createFeatureCollectionSource();
        map.value.addLayer(
          {
            id: `${this.key}`,
            type: 'line',
            source: `${this.key}`,
            paint: _paint
          },
          this.beforeId
        );
      }
    }
  }
}

/**
 * 点圆图层
 */
export class CreateCycleLayer extends CreateLayer {
  constructor(key: string, paint: CirclePaint, beforeId?: string) {
    super(key, paint, beforeId);
    this.createLayer();
  }

  // 创建图层
  public createLayer() {
    if (!map.value.getLayer(`${this.key}`)) {
      if (!map.value.getSource(`${this.key}`)) {
        const _paint = this.paint as CirclePaint;
        this.createFeatureCollectionSource();
        map.value.addLayer(
          {
            id: `${this.key}`,
            type: 'circle',
            source: `${this.key}`,
            paint: _paint
          },
          this.beforeId
        );
      }
    }
  }
}

/**
 * 图片 marker 图层
 */
export class CreateImgMarkerLayer extends CreateLayer {
  protected imgPath: string;
  protected iconSize: number;
  constructor(key: string, paint: SymbolPaint, img: string, iconSize = 1) {
    super(key, paint);
    this.imgPath = img;
    this.iconSize = iconSize;
    this.createMapImage();
    this.createLayer();
  }
  // 地图增加图片
  public createMapImage() {
    if (map.value.hasImage(this.key + 'image') || !this.imgPath) return;
    map.value.loadImage(this.imgPath, (err, img) => {
      if (err) throw err;
      if (img) {
        map.value.addImage(this.key + 'image', img);
      } else {
        throw new Error('image is undefined');
      }
    });
  }

  // 创建图层
  public createLayer() {
    if (!map.value.getLayer(`${this.key}`)) {
      if (!map.value.getSource(`${this.key}`)) {
        const _paint = this.paint as SymbolPaint;
        this.createFeatureCollectionSource();
        map.value.addLayer({
          id: `${this.key}`,
          type: 'symbol',
          source: `${this.key}`,
          paint: _paint,
          layout: {
            'icon-image': this.imgPath ? `${this.key}image` : ['get', 'icon'], // 创建图层时，未指定图层统一iconImage，则使用features数据内自定义iconImage
            'icon-size': this.iconSize,
            'icon-offset': [0, -20],
            'icon-allow-overlap': true
          }
        });
      }
    }
  }
}

/**
 * 填充图层
 */
export class CreateFillLayer extends CreateLayer {
  constructor(key: string, paint: FillPaint, beforeId?: string) {
    super(key, paint, beforeId);
    this.createLayer();
  }

  // 创建图层
  public createLayer() {
    if (!map.value.getLayer(`${this.key}`)) {
      if (!map.value.getSource(`${this.key}`)) {
        const _paint = this.paint as FillPaint;
        this.createFeatureCollectionSource();
        map.value.addLayer(
          {
            id: `${this.key}`,
            type: 'fill',
            source: `${this.key}`,
            paint: _paint
          },
          this.beforeId
        );
      }
    }
  }
}

/*  工具函数
------------------------------------------------ */
/**
 * 计算圆圈坐标genjson数据
 * @param {Array} center 中心点 [lng,lat]
 * @param {Number} radiusInKm 半径 Km
 * @param {Number} points 圆圈的等分顶点数
 */
export const createGeoJSONCircle = (
  center: [number, number],
  radiusInKm: number,
  points = 32
) => {
  const coords = {
    latitude: center[1],
    longitude: center[0]
  };
  const km = radiusInKm;
  const ret = [];
  const distanceX = km / (111.32 * Math.cos((coords.latitude * Math.PI) / 180));
  const distanceY = km / 110.574;
  let theta, x, y;
  for (let i = 0; i < points; i++) {
    theta = (i / points) * (2 * Math.PI);
    x = distanceX * Math.cos(theta);
    y = distanceY * Math.sin(theta);
    ret.push([coords.longitude + x, coords.latitude + y]);
  }
  ret.push(ret[0]);
  return ret;
};

/**
 * 地图增加图片
 * @param {String} key 图片key
 * @param {String} url 图片url
 */
export const createMapImage = (key: string, url: string) => {
  if (map.value.hasImage(key) || !url) return;
  map.value.loadImage(url, (err, img) => {
    if (err) throw err;
    if (img) {
      map.value.addImage(key, img);
    } else {
      throw new Error('image is undefined');
    }
  });
};
// 递归找出树形列表某个节点的数据
// @ts-ignore
export const getNode = (layerId: string, treeData: any[]) => {
  for (let i = 0; i < treeData.length; i++) {
    const node = treeData[i];
    if (node.layerId === parseInt(layerId)) {
      return node;
    } else if (node.children && node.children.length > 0) {
      // @ts-ignore
      const result = getNode(layerId, node.children);
      if (result) {
        return result;
      }
    }
  }
};
