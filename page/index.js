import { createWidget, widget, align } from '@zos/ui'
import { px } from '@zos/utils'

Page({
  build() {
    createWidget(widget.TEXT, {
      x: px(0),
      y: px(0),
      w: px(416),
      h: px(416),
      text: 'Wird',
      text_size: px(64),
      color: 0xffffff,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })
  }
})
