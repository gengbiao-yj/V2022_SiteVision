// 点图层修改坐标点
import { map, MapFlyTo } from '@/views/Map/utils';
import { createGeoJSONCircle } from '@/utils';
import { MapMouseEvent } from 'mapbox-gl';

const newEndPoint = reactive<{
  value: [number, number];
  reset: Function;
}>({
  value: [0, 0],
  reset() {
    const lineSource = map.value.getSource(
      'changePointLayerFeature_lineSource'
    );
    if (!!lineSource && lineSource.type === 'geojson') {
      lineSource &&
        lineSource.setData({
          type: 'FeatureCollection',
          features: [
            {
              id: new Date().getTime(),
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'MultiLineString',
                coordinates: [[]]
              }
            }
          ]
        });
    }

    const pointSource = map.value.getSource(
      'changePointLayerFeature_pointSource'
    );
    if (!!pointSource && pointSource.type === 'geojson') {
      pointSource &&
        pointSource.setData({
          type: 'FeatureCollection',
          features: [
            {
              id: new Date().getTime(),
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'Point',
                coordinates: []
              }
            }
          ]
        });
    }
  }
});

let _start: [number, number] = [0, 0];

export const handleInitPointLayerChangeGeo = (start: [number, number]) => {
  _start = start;
  const ret = createGeoJSONCircle(_start, 0.15, 4);
  const end = ret[0];
  if (!map.value.getLayer('changePointLayerFeature_indicatorLine')) {
    map.value.addSource('changePointLayerFeature_lineSource', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          {
            id: new Date().getTime(),
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'MultiLineString',
              coordinates: [[start, end]]
            }
          }
        ]
      }
    });
    map.value.addSource('changePointLayerFeature_pointSource', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          {
            id: new Date().getTime(),
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'Point',
              coordinates: end
            }
          }
        ]
      }
    });
    const img = require('@/assets/img/map/dizhi.png');
    map.value.loadImage(img, (error, image) => {
      if (error) throw error;
      if (
        !map.value.hasImage('changePointLayerFeature_indicatorImage') &&
        image
      ) {
        map.value.addImage('changePointLayerFeature_indicatorImage', image);
      }
    });
    map.value.addLayer({
      id: 'changePointLayerFeature_indicatorLine',
      type: 'line',
      source: 'changePointLayerFeature_lineSource',
      paint: {
        'line-color': 'rgb(255,151,75)',
        'line-dasharray': [8, 8],
        'line-width': 2
      },
      minzoom: 12,
      maxzoom: 18
    });
    map.value.addLayer({
      id: 'changePointLayerFeature_indicatorPoint',
      type: 'symbol',
      source: 'changePointLayerFeature_pointSource',
      paint: {},
      layout: {
        'icon-image': 'changePointLayerFeature_indicatorImage',
        'icon-size': 1,
        'icon-offset': [0, -10],
        'icon-allow-overlap': true
      },
      minzoom: 12,
      maxzoom: 18
    });

    const onMove = (e: MapMouseEvent) => {
      const _newEndPoint = [e.lngLat.lng, e.lngLat.lat];

      const lineSource = map.value.getSource(
        'changePointLayerFeature_lineSource'
      );
      if (lineSource.type === 'geojson') {
        lineSource &&
          lineSource.setData({
            type: 'FeatureCollection',
            features: [
              {
                id: new Date().getTime(),
                type: 'Feature',
                properties: {},
                geometry: {
                  type: 'MultiLineString',
                  coordinates: [[_start, _newEndPoint]]
                }
              }
            ]
          });
      }

      const pointSource = map.value.getSource(
        'changePointLayerFeature_pointSource'
      );
      if (pointSource.type === 'geojson') {
        pointSource &&
          pointSource.setData({
            type: 'FeatureCollection',
            features: [
              {
                id: new Date().getTime(),
                type: 'Feature',
                properties: {},
                geometry: {
                  type: 'Point',
                  coordinates: _newEndPoint
                }
              }
            ]
          });
      }
    };
    const onUp = (e: MapMouseEvent) => {
      newEndPoint.value = [e.lngLat.lng, e.lngLat.lat];
      map.value.off('mousemove', onMove);
    };
    map.value.on(
      'mousedown',
      'changePointLayerFeature_indicatorPoint',
      (e: any) => {
        e.preventDefault();
        map.value.on('mousemove', onMove);
        map.value.once('mouseup', onUp);
      }
    );
    map.value.on('mouseenter', 'changePointLayerFeature_indicatorPoint', () => {
      map.value.setCursor('pointer');
    });
    map.value.on('mousemove', 'changePointLayerFeature_indicatorPoint', () => {
      map.value.setCursor('default');
    });
  } else {
    const lineSource = map.value.getSource(
      'changePointLayerFeature_lineSource'
    );
    if (!!lineSource && lineSource.type === 'geojson') {
      lineSource &&
        lineSource.setData({
          type: 'FeatureCollection',
          features: [
            {
              id: new Date().getTime(),
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'MultiLineString',
                coordinates: [[_start, end]]
              }
            }
          ]
        });
    }

    const pointSource = map.value.getSource(
      'changePointLayerFeature_pointSource'
    );
    if (!!pointSource && pointSource.type === 'geojson') {
      pointSource &&
        pointSource.setData({
          type: 'FeatureCollection',
          features: [
            {
              id: new Date().getTime(),
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'Point',
                coordinates: end
              }
            }
          ]
        });
    }
  }
  MapFlyTo(16, _start);
  return newEndPoint;
};
