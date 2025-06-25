/* eslint-disable */
import { defineComponent, h, type VNode } from 'vue';
import './PopupPolygonList.scss';

export const createPopupPolygonList = () => {
  const PopupPolygonList = defineComponent({
    name: 'PopupPolygonList',
    props: {
      features: {
        type: Array,
        required: true
      },
      handleClick: {
        type: Function,
        required: true
      }
    },
    mounted() {},
    data() {
      return {};
    },
    methods: {},
    render(): VNode {
      return h(
        'div',
        {
          class: 'polygon-list'
        },
        [
          h(
            'div',
            {
              class: 'polygon-list__title'
            },
            `图例列表`
          ),
          // 列表项
          this.features.map((e: any, i: number) => {
            const name = e.properties.name;
            const layerName = e.properties.layername;
            const id = e.properties.id;
            return h(
              'div',
              {
                class: 'polygon-list__item',
                onClick: () => {
                  this.handleClick(e);
                }
              },
              [
                h(
                  'span',
                  {
                    class: 'block-info__item--icon'
                  },
                  `${i + 1}`
                ),
                h(
                  'span',
                  {
                    class: 'block-info__item--info'
                  },
                  `【${layerName}】-${name ? name : id}`
                )
              ]
            );
          })
        ]
      );
    }
  });

  return { PopupPolygonList };
};
