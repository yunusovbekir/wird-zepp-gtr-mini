import { createWidget, widget, align } from '@zos/ui'
import { px } from '@zos/utils'
import { back } from '@zos/router'
import {
  onGesture,
  offGesture,
  GESTURE_LEFT,
  GESTURE_RIGHT
} from '@zos/interaction'

Page({
  build() {
    createWidget(widget.TEXT, {
      x: px(88),
      y: px(100),
      w: px(240),
      h: px(64),
      text: 'Settings',
      text_size: px(44),
      color: 0xffffff,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    createWidget(widget.TEXT, {
      x: px(68),
      y: px(190),
      w: px(280),
      h: px(50),
      text: 'Nothing to set yet.',
      text_size: px(30),
      color: 0x9e9e9e,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    // Swipe left or right goes back to the list (same approach as the counter).
    onGesture({
      callback: (event) => {
        if (event === GESTURE_LEFT || event === GESTURE_RIGHT) {
          back()
          return true
        }
        return false
      }
    })
  },

  onDestroy() {
    offGesture()
  }
})
