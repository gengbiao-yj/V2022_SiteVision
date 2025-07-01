import { isIframe, storage } from '@/utils';
import { filterTreeRef, getNode, MapFlyTo } from '@/views/Map/utils';

const _isIframe = isIframe();

export const handleFindPointLayerItem = () => {
  if (_isIframe) {
    const savedEvent = storage.getSession('pendingEvent').value;
    if (savedEvent) {
      const data = JSON.parse(savedEvent.data);
      // @ts-ignore
      const treeNode = getNode(data.layerId + '', filterTreeRef.value?.data);
      filterTreeRef.value!.setChecked(treeNode.id, false, true);
      const ti = setTimeout(() => {
        filterTreeRef.value!.setChecked(treeNode.id, true, true);
        MapFlyTo(13, JSON.parse(data.lngLat));
        clearTimeout(ti);
      }, 50);
      sessionStorage.removeItem('pendingEvent');
    }
  }
};
