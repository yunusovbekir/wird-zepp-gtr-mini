import { createWidget, widget, align, prop } from '@zos/ui'
import { px } from '@zos/utils'
import { onKey, offKey, KEY_SELECT, KEY_EVENT_CLICK } from '@zos/interaction'
import {
  Vibrator,
  VIBRATOR_SCENE_SHORT_LIGHT,
  VIBRATOR_SCENE_DURATION
} from '@zos/sensor'
import { getState, setState, subscribe } from '../lib/counter-state'

const COLOR_DEFAULT = 0xffffff
const COLOR_REACHED = 0x4caf50

function countColor(s) {
  return s.count >= s.target ? COLOR_REACHED : COLOR_DEFAULT
}

Page({
  build() {
    const s = getState()

    this.vibrator = new Vibrator()
    this.vibrator.setMode(VIBRATOR_SCENE_SHORT_LIGHT)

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
      color: countColor(s),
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

    // Only the side button counts. Returning true skips the system default.
    // Screen taps are not handled anywhere, so they never change the count.
    onKey({
      callback: (key, keyEvent) => {
        if (key === KEY_SELECT && keyEvent === KEY_EVENT_CLICK) {
          this.increment()
          return true
        }
        return false
      }
    })
  },

  increment() {
    const { count, target } = getState()
    const next = count + 1
    setState({ count: next })
    // Long pulse only on the exact press that reaches the target.
    // Counting continues past it, so later presses are short again.
    // Stop first so a previous pulse never blocks the next one.
    this.vibrator.stop()
    this.vibrator.setMode(
      next === target ? VIBRATOR_SCENE_DURATION : VIBRATOR_SCENE_SHORT_LIGHT
    )
    this.vibrator.start()
  },

  render(s) {
    this.nameText.setProperty(prop.TEXT, s.name)
    this.countText.setProperty(prop.TEXT, String(s.count))
    this.countText.setProperty(prop.COLOR, countColor(s))
    this.targetText.setProperty(prop.TEXT, '/ ' + s.target)
  },

  onDestroy() {
    offKey()
    if (this.vibrator) this.vibrator.stop()
    if (this.unsubscribe) this.unsubscribe()
  }
})
