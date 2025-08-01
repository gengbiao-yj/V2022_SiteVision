/**
 * 第三方 - 高德地图 API
 */
import axios from 'axios';
import { AMAP } from '@/plugin/Axios/config';
import { FeatureCollection, GeoJsonProperties, Polygon } from 'geojson';

// IP 定位
const amapIP = async () => {
  try {
    const { data } = await axios.get('https://restapi.amap.com/v3/ip', {
      params: {
        key: AMAP.AMAP_WEBKEY
      }
    });
    // const data = {
    //   status: '1',
    //   info: 'OK',
    //   infocode: '10000',
    //   // province: '江苏省',
    //   // city: '南京市',
    //   // adcode: '320100',
    //   // rectangle: '118.4253323,31.80452471;119.050169,32.39401346',
    //   // centerLngLat: {
    //   //   lng: 118.73775065,
    //   //   lat: 32.099269084999996
    //   // }
    //   province: '上海市',
    //   city: '上海市',
    //   adcode: '310000',
    //   rectangle: '118.4253323,31.80452471;119.050169,32.39401346',
    //   centerLngLat: {
    //     lng: 121.472644,
    //     lat: 31.231706
    //   }
    // };
    return Promise.resolve(data) as Promise<AmapV3IP>;
  } catch (error) {
    return Promise.reject(error);
  }
};

// 地址搜索
const inputtips = async (
  keywords: string,
  datatype: string,
  location: string
) => {
  try {
    const { data } = await axios.get(
      'https://restapi.amap.com/v3/assistant/inputtips',
      {
        params: {
          key: AMAP.AMAP_WEBKEY,
          keywords,
          datatype,
          location
        }
      }
    );
    return Promise.resolve(data) as Promise<Inputtips>;
  } catch (error) {
    return Promise.reject(error);
  }
};

// 经纬度查询地址
const getRegeo = async (location: string) => {
  try {
    const { data } = await axios.get(
      'https://restapi.amap.com/v3/geocode/regeo',
      {
        params: {
          key: AMAP.AMAP_WEBKEY,
          location
        }
      }
    );
    return Promise.resolve(data) as Promise<Geocode>;
  } catch (error) {
    return Promise.reject(error);
  }
};

// mapbox isochrone 导航 - 交通工具行驶范围计算
const mapBoxIsochrone = async (
  type: 'walking' | 'cycling' | 'driving',
  lng: number,
  lat: number,
  minutes: number
) => {
  try {
    const { data } = await axios.get(
      `https://api.mapbox.com/isochrone/v1/mapbox/${type}/${lng},${lat}`,
      {
        params: {
          contours_minutes: minutes,
          polygons: true,
          denoise: 1,
          generalize: 1,
          access_token: AMAP.AMAP_ACCESSTOKEN
        }
      }
    );
    return Promise.resolve(data) as Promise<
      FeatureCollection<Polygon, GeoJsonProperties>
    >;
  } catch (error) {
    return Promise.reject(error);
  }
};

// mapbox isochrone 导航 - 交通工具行驶轨迹计算
const mapBoxDirections = async (
  type: 'walking' | 'cycling' | 'driving',
  start: number[],
  end: number[]
) => {
  try {
    const { data } = await axios.get(
      `https://api.mapbox.com/directions/v5/mapbox/${type}/${start[0]},${start[1]};${end[0]},${end[1]}`,
      {
        params: {
          geometries: 'geojson',
          overview: 'full',
          steps: false,
          access_token: AMAP.AMAP_ACCESSTOKEN
        }
      }
    );
    return Promise.resolve(data) as Promise<{
      routes: {
        distance: number;
        geometry: { coordinates: number[][]; type: string };
      }[];
    }>;
  } catch (error) {
    return Promise.reject(error);
  }
};

export { amapIP, mapBoxIsochrone, inputtips, getRegeo, mapBoxDirections };
