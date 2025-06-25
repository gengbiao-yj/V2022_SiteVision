/* eslint-disable */
import { defineComponent, h, type VNode } from 'vue';
import './PopupEditor.scss';
// @ts-ignore
import echarts from '@/plugin/Echarts';

export const createBusinessPopupEditor = () => {
  const BusinessPopupEditor = defineComponent({
    name: 'BusinessPopupEditor',
    props: {
      ranking: {
        type: String,
        required: true
      },
      level: {
        type: String,
        required: true
      },
      sumScore: {
        type: String,
        required: true
      },
      id: {
        type: String,
        required: true
      },
      properties: {
        type: Object,
        required: true
      },
      excludeKeys: {
        type: Array,
        required: true
      }
    },
    mounted() {
      this.$nextTick(() => {
        const container = this.$refs.chartContainer as HTMLElement;
        if (container) {
          this.createEcharts(container); // 传递容器元素
        }
      });
    },
    data() {
      return {};
    },
    methods: {
      createEcharts(container: HTMLElement) {
        container.style.width = '70%';
        container.style.height = '100%';
        const chart = echarts.init(container);
        const option = {
          title: {
            text: '',
            show: false
          },
          legend: {
            data: [],
            show: false
          },
          radar: {
            // shape: 'circle',
            radius: '75%',
            indicator: Object.entries(this.properties)
              .filter(([key]) => !this.excludeKeys.includes(key))
              .map(([key, value]) => {
                const _value = JSON.parse(value);
                return {
                  name: `${_value.name}${_value.score}分`,
                  max: 100
                };
              }),
            axisName: {
              lineHeight: -12,
              fontSize: 12,
              color: '#333'
            }
          },
          series: [
            {
              name: 'Budget vs spending',
              type: 'radar',
              emphasis: {
                lineStyle: {
                  width: 4
                }
              },
              data: [
                {
                  value: Object.entries(this.properties)
                    .filter(([key]) => !this.excludeKeys.includes(key))
                    .map(([key, value]) => {
                      const _value = JSON.parse(value);
                      return parseFloat(_value.score);
                    }),
                  name: '',
                  areaStyle: {
                    color: 'rgba(52,255,218,0.6)'
                  }
                }
              ]
            }
          ]
        };
        option && chart.setOption(option);
      }
    },
    render(): VNode {
      return h(
        'div',
        {
          class: 'block-info'
        },
        [
          // 标题
          h(
            'div',
            {
              class: 'block-info__header'
            },
            `${this.ranking}${this.id}`
          ),
          // 概览
          h(
            'div',
            {
              class: 'block-info__overview'
            },
            [
              h(
                'div',
                {
                  class: 'block-info__overview--left'
                },
                [
                  h('span', this.level),
                  h('span', '商圈等级'),
                  h('span', this.sumScore),
                  h('span', '商圈评分')
                ]
              ),
              h('div', {
                class: 'block-info__overview--right',
                ref: 'chartContainer'
              })
            ]
          ),
          // 列表
          h(
            'div',
            {
              class: 'block-info__content'
            },
            Object.entries(this.properties)
              .filter(([key]) => !this.excludeKeys.includes(key))
              .map(([key, value]) => {
                const _value = JSON.parse(value);
                return h(
                  'div',
                  {
                    class: 'block-info__item'
                  },
                  [h('span', _value.total), h('span', _value.name)]
                );
              })
          )
        ]
      );
    }
  });

  return { BusinessPopupEditor };
};
