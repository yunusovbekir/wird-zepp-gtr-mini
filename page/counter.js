import { createWidget, widget, align, prop } from '@zos/ui'
import { px } from '@zos/utils'
import { getState, subscribe } from '../lib/counter-state'

Page({
  build() {
    const s = getState()

    // Safe area: the top text sits at y=64, where the circle is ~300px wide.
    this.nameText = createWidget(widget.TEXT, {
      x: px(88),
      y: px(64),
      w: px(240),
      h: px(52),
      text: s.name,
      text_size: px(36),
      color: 0xffffff,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    this.countText = createWidget(widget.TEXT, {
      x: px(88),
      y: px(130),
      w: px(240),
      h: px(130),
      text: String(s.count),
      text_size: px(112),
      color: 0xffffff,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    this.targetText = createWidget(widget.TEXT, {
      x: px(128),
      y: px(268),
      w: px(160),
      h: px(56),
      text: '/ ' + s.target,
      text_size: px(44),
      color: 0x9e9e9e,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    this.unsubscribe = subscribe((next) => this.render(next))
  },

  render(s) {
    this.nameText.setProperty(prop.TEXT, s.name)
    this.countText.setProperty(prop.TEXT, String(s.count))
    this.targetText.setProperty(prop.TEXT, '/ ' + s.target)
  },

  onDestroy() {
    if (this.unsubscribe) this.unsubscribe()
  }
})
