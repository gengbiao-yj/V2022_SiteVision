import { isIframe, storage } from '@/utils';
import { filterTreeRef, getNode, MapFlyTo } from '@/views/Map/utils';
import axios from 'axios';

const _isIframe = isIframe();

// 找到地图点位图层某项，显示并跳转至该数据点
export const handleFindPointLayerItem = () => {
  if (_isIframe) {
    const savedEvent = storage.getSession('pendingEvent').value;
    if (savedEvent && savedEvent.data) {
      const data = JSON.parse(savedEvent.data);
      // @ts-ignore
      const treeNode = getNode(data.layerId + '', filterTreeRef.value?.data);
      filterTreeRef.value!.setChecked(treeNode.id, false, true);
      const ti = setTimeout(() => {
        filterTreeRef.value!.setChecked(treeNode.id, true, true);
        MapFlyTo(13, JSON.parse(data.lngLat));
        clearTimeout(ti);
      }, 50);
      storage.setSession('pendingEvent', {});
    }
  }
};

// 调用外部接口(数据外抛)
export const callTheExternalInterface = (
  apiList: any[],
  layerId: any,
  action: string,
  data: any
) => {
  if (Array.isArray(apiList) && _isIframe) {
    const config = apiList.find(
      (e: any) => e.layerId === parseInt(layerId) && e.action === action
    );
    if (config) {
      axios({
        url: config.url,
        // method: config.method,
        method: 'post',
        data
      }).then(res => {
        if (res.status === 200 && !!config.callBackUrl) {
          if (res.data.code === 10001) {
            const params = {
              ...res.data.data,
              projectId: data.projectId,
              userId: data.platuserid,
              positionId: data.positionId
            };
            axios({
              url: config.callBackUrl,
              // method: config.callBackMethod,
              method: 'post',
              data: params,
              params
            });
          }
        }
      });
    }
  }
};
