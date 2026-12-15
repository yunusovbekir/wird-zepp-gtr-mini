import { createWidget, widget, align, prop } from '@zos/ui'
import { px } from '@zos/utils'
import { back } from '@zos/router'
import {
  onGesture,
  offGesture,
  GESTURE_LEFT,
  GESTURE_RIGHT
} from '@zos/interaction'
import { Vibrator, VIBRATOR_SCENE_NOTIFICATION } from '@zos/sensor'
import { resetStats } from '../lib/stats-storage'

// Reset needs two taps. The first one expires after this time (milliseconds).
const CONFIRM_MS = 4000
// A second tap sooner than this is taken as an accidental double tap.
const MIN_CONFIRM_MS = 600

const COLOR_DANGER = 0xff6b6b

// setProperty(prop.MORE) on a button needs the whole geometry again.
function resetButton(label, normalColor, textColor) {
  return {
    x: px(68),
    y: px(172),
    w: px(280),
    h: px(80),
    radius: px(40),
    normal_color: normalColor,
    press_color: 0x383838,
    text: label,
    text_size: px(30),
    color: textColor
  }
}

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

    this.armedAt = 0
    this.confirmTimer = null
    this.button = createWidget(widget.BUTTON, {
      ...resetButton('Reset statistics', 0x1e1e1e, COLOR_DANGER),
      click_func: () => this.onResetTap()
    })

    this.hint = createWidget(widget.TEXT, {
      x: px(68),
      y: px(268),
      w: px(280),
      h: px(50),
      text: 'Your dhikrs are kept.',
      text_size: px(24),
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

  onResetTap() {
    const now = Date.now()
    if (!this.armedAt) {
      this.armedAt = now
      this.show('Tap again to erase', 0x8b1e1e, 0xffffff, 'All history will be lost.')
      this.confirmTimer = setTimeout(() => this.disarm(), CONFIRM_MS)
      return
    }
    if (now - this.armedAt < MIN_CONFIRM_MS) return

    resetStats()
    this.disarm()
    this.hint.setProperty(prop.TEXT, 'Statistics cleared.')
    const vibrator = new Vibrator()
    vibrator.setMode(VIBRATOR_SCENE_NOTIFICATION)
    vibrator.start()
    this.vibrator = vibrator
  },

  disarm() {
    this.clearConfirmTimer()
    this.armedAt = 0
    this.show('Reset statistics', 0x1e1e1e, COLOR_DANGER, 'Your dhikrs are kept.')
  },

  show(label, normalColor, textColor, hint) {
    this.button.setProperty(prop.MORE, resetButton(label, normalColor, textColor))
    this.hint.setProperty(prop.TEXT, hint)
  },

  clearConfirmTimer() {
    if (this.confirmTimer !== null) {
      clearTimeout(this.confirmTimer)
      this.confirmTimer = null
    }
  },

  onDestroy() {
    offGesture()
    this.clearConfirmTimer()
    if (this.vibrator) this.vibrator.stop()
  }
})
