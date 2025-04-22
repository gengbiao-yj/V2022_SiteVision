/* eslint-disable */
import { defineComponent, h, type VNode } from 'vue';
import { ElForm, ElFormItem, ElInput, ElTag, ElButton } from 'element-plus';

export const handleCreatePopupEditor = () => {
  const PopupEditor = defineComponent({
    props: {
      plotName: {
        type: String,
        default: ''
      },
      plotTagList: {
        type: Object,
        required: true
      },
      userId: {
        type: Number,
        required: true
      },
      plotTagId: {
        type: Object,
        required: true
      },
      disabled: {
        type: Object,
        required: true
      },
      updatePlotName: {
        type: Function,
        required: true
      },
      updatePlotId: {
        type: Function,
        required: true
      },
      updatePlotTagList: {
        type: Function,
        required: true
      }
    },
    data() {
      return {
        form: {
          _plotName: this.plotName
        },
        inputValue: '',
        inputVisible: false
      };
    },
    methods: {
      handleBlur() {
        this.updatePlotName(this.form._plotName);
      },
      handleClose(i: number) {
        (this.plotTagList.value as Array<any>).splice(i, 1);
        this.updatePlotTagList();
      },
      showInput() {
        this.inputVisible = true;
      },
      handleInputConfirm() {
        if (this.inputValue) {
          (this.plotTagList.value as Array<any>).push({
            name: this.inputValue,
            userId: this.userId
          });
        }
        this.inputVisible = false;
        this.inputValue = '';
        this.updatePlotTagList();
      },
      handleEffect(id: number) {
        const arr = this.plotTagId.value.split(',');
        return arr.includes(id + '') ? 'dark' : 'light';
      }
    },
    render(): VNode {
      return h(
        ElForm,
        {
          model: this.form,
          labelPosition: 'top',
          size: 'small',
          style: { width: '300px' }
        },
        [
          h(ElFormItem, { label: '名称' }, [
            h(ElInput, {
              modelValue: this.form._plotName,
              'onUpdate:modelValue': (val: string) =>
                (this.form._plotName = val),
              placeholder: '请输入标题',
              size: 'small',
              readonly: this.disabled.value,
              onChange: this.handleBlur
            })
          ]),
          h(ElFormItem, { label: '标签' }, [
            ...(this.plotTagList.value as Array<any>).map((tag, i) =>
              h(
                ElTag,
                {
                  key: tag.name + i,
                  closable: !this.disabled.value,
                  disableTransitions: false,
                  effect: this.handleEffect(tag.id),
                  style: { marginRight: '10px', cursor: 'pointer' },
                  onClose: () => this.handleClose(i),
                  onClick: () => {
                    if (this.disabled.value) return;
                    const arr = this.plotTagId.value.split(',');
                    arr.includes(tag.id + '')
                      ? arr.splice(arr.indexOf(tag.id), 1)
                      : arr.push(tag.id);
                    // eslint-disable-next-line vue/no-mutating-props
                    this.plotTagId.value = arr
                      .filter((e: string) => !!e)
                      .join(',');
                    this.updatePlotId();
                  }
                },
                () => tag.name
              )
            ),
            this.inputVisible
              ? h(ElInput, {
                  ref: 'inputRef',
                  modelValue: this.inputValue,
                  'onUpdate:modelValue': (val: string) =>
                    (this.inputValue = val),
                  class: 'w-20',
                  size: 'small',
                  placeholder: '回车确认添加',
                  onKeyup: (e: KeyboardEvent) => {
                    if (e.key === 'Enter') this.handleInputConfirm();
                  }
                })
              : h(
                  ElButton,
                  {
                    size: 'small',
                    style: { height: '22px' },
                    disabled: this.disabled.value,
                    onClick: this.showInput
                  },
                  () => '+ 添加'
                )
          ])
        ]
      );
    }
  });

  return { PopupEditor };
};
