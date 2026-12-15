import { createWidget, widget, align, prop } from '@zos/ui'
import { px } from '@zos/utils'
import {
  onKey,
  offKey,
  onGesture,
  offGesture,
  GESTURE_LEFT,
  GESTURE_RIGHT,
  KEY_HOME,
  KEY_EVENT_PRESS,
  KEY_EVENT_RELEASE
} from '@zos/interaction'
import {
  Vibrator,
  VIBRATOR_SCENE_SHORT_LIGHT,
  VIBRATOR_SCENE_DURATION,
  VIBRATOR_SCENE_NOTIFICATION
} from '@zos/sensor'
import { back } from '@zos/router'
import { setPageBrightTime, resetPageBrightTime } from '@zos/display'
import { getState, setState, subscribe } from '../lib/counter-state'
import { getDhikrCount, setDhikrCount } from '../lib/dhikr-storage'
import { logDhikr, flushStats, getRoundsOn } from '../lib/stats-storage'
import { dayNumber, formatCount } from '../lib/stats'

// Set to true to log every key event (key code and event) to the console.
const DEBUG_KEYS = false

// How long the side button must be held to reset the count (milliseconds).
const RESET_HOLD_MS = 3000

// A press only changes memory. The count and the statistics are saved this
// long after the last press, and at the latest this long after the first
// unsaved one (milliseconds), and when the page closes.
const SAVE_DELAY_MS = 3000
const SAVE_MAX_MS = 5000

// Keep the screen lit on this page for this long (milliseconds), so the app
// is not closed by the system screen-off. Set to 0 to switch it off.
// Docs: setPageBrightTime, API_LEVEL 2.0, range 1000 - 2147483000, default 10000.
const KEEP_SCREEN_ON_MS = 10 * 60 * 1000

const COLOR_DEFAULT = 0xffffff
const COLOR_REACHED = 0x4caf50

function countColor(s) {
  return s.count >= s.target ? COLOR_REACHED : COLOR_DEFAULT
}

Page({
  // The list page passes { id, name, target } as a JSON string.
  onInit(params) {
    try {
      const { id, name, target } = JSON.parse(params)
      const patch = { id: null }
      if (typeof id === 'string' && id) patch.id = id
      if (typeof name === 'string' && name) patch.name = name
      if (Number.isInteger(target) && target > 0) patch.target = target
      setState(patch)
    } catch (e) {
      // No or bad params: keep the default name and target.
    }
  },

  build() {
    // Load before reading state and before subscribing, so loading never saves.
    const saved = this.currentId() ? getDhikrCount(this.currentId()) : 0
    // A saved count over the target (the target was lowered on the phone,
    // or an older version counted past it) starts from 0.
    setState({ count: saved <= getState().target ? saved : 0 })
    const s = getState()
    this.rounds = this.currentId() ? getRoundsOn(dayNumber(), this.currentId()) : 0
    this.saveTimer = null
    this.maxTimer = null

    if (KEEP_SCREEN_ON_MS > 0) {
      const result = setPageBrightTime({ brightTime: KEEP_SCREEN_ON_MS })
      console.log('setPageBrightTime result', result)
    }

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

    // Rounds of this dhikr completed today. A reset keeps them.
    this.todayText = createWidget(widget.TEXT, {
      x: px(88),
      y: px(336),
      w: px(240),
      h: px(36),
      text: this.todayLabel(this.rounds),
      text_size: px(26),
      color: 0x9e9e9e,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V
    })

    this.shown = s
    this.unsubscribe = subscribe((next) => this.render(next))

    // Only the side button (KEY_HOME) counts. Returning true skips the system default.
    // Screen taps are not handled anywhere, so they never change the count.
    // The hold is built from PRESS + RELEASE and a timer, because the docs
    // give no fixed time for KEY_EVENT_LONG_PRESS.
    // Swipe left or right goes back to the list. The docs do not say what
    // the system does on swipe, so this is explicit. Returning true skips
    // the default, so it cannot go back twice.
    onGesture({
      callback: (event) => {
        if (event === GESTURE_LEFT || event === GESTURE_RIGHT) {
          back()
          return true
        }
        return false
      }
    })

    this.holdTimer = null
    this.resetDone = false
    onKey({
      callback: (key, keyEvent) => {
        if (DEBUG_KEYS) console.log('key', key, 'event', keyEvent)
        // The GTR Mini has one physical key, and the docs name it KEY_HOME.
        if (key !== KEY_HOME) return false
        if (keyEvent === KEY_EVENT_PRESS) {
          this.onButtonDown()
        } else if (keyEvent === KEY_EVENT_RELEASE) {
          this.onButtonUp()
        }
        return true
      }
    })
  },

  onButtonDown() {
    this.clearHoldTimer()
    this.resetDone = false
    this.holdTimer = setTimeout(() => {
      this.holdTimer = null
      this.resetDone = true
      this.reset()
    }, RESET_HOLD_MS)
  },

  onButtonUp() {
    this.clearHoldTimer()
    // A short press counts on release. After a reset, the release does not.
    if (!this.resetDone) this.increment()
    this.resetDone = false
  },

  todayLabel(n) {
    return 'Today ' + formatCount(n)
  },

  // Adds this press to the statistics (memory only until flush).
  log(roundDone) {
    const { id, name } = getState()
    if (!id) return
    logDhikr(id, name, roundDone)
    if (roundDone) {
      this.rounds += 1
      this.todayText.setProperty(prop.TEXT, this.todayLabel(this.rounds))
    }
  },

  // Saves soon: after a quiet moment, or after SAVE_MAX_MS of steady pressing.
  scheduleSave() {
    if (this.saveTimer !== null) clearTimeout(this.saveTimer)
    this.saveTimer = setTimeout(() => this.flush(), SAVE_DELAY_MS)
    if (this.maxTimer === null) {
      this.maxTimer = setTimeout(() => this.flush(), SAVE_MAX_MS)
    }
  },

  flush() {
    this.clearSaveTimers()
    this.save(getState().count)
    flushStats()
  },

  clearSaveTimers() {
    if (this.saveTimer !== null) clearTimeout(this.saveTimer)
    if (this.maxTimer !== null) clearTimeout(this.maxTimer)
    this.saveTimer = null
    this.maxTimer = null
  },

  currentId() {
    return getState().id
  },

  // Without an id (bad params) the count still works but is not saved.
  save(count) {
    const id = this.currentId()
    if (id) setDhikrCount(id, count)
  },

  clearHoldTimer() {
    if (this.holdTimer !== null) {
      clearTimeout(this.holdTimer)
      this.holdTimer = null
    }
  },

  vibrate(mode) {
    // Stop first so a previous pulse never blocks the next one.
    this.vibrator.stop()
    this.vibrator.setMode(mode)
    this.vibrator.start()
  },

  increment() {
    const { count, target } = getState()
    // The press that reaches the target completes the round and shows it in
    // green. The press after that starts the next round at 1.
    const next = count >= target ? 1 : count + 1
    const roundDone = next === target
    setState({ count: next })
    // Long pulse when a round is completed.
    this.vibrate(
      roundDone ? VIBRATOR_SCENE_DURATION : VIBRATOR_SCENE_SHORT_LIGHT
    )
    this.log(roundDone)
    this.scheduleSave()
  },

  reset() {
    setState({ count: 0 })
    this.flush()
    // Two short pulses: different from the short and long count pulses.
    this.vibrate(VIBRATOR_SCENE_NOTIFICATION)
  },

  // Only touches the widgets whose value changed.
  render(s) {
    const old = this.shown
    this.shown = s
    if (s.name !== old.name) this.nameText.setProperty(prop.TEXT, s.name)
    if (s.count !== old.count) this.countText.setProperty(prop.TEXT, String(s.count))
    if (countColor(s) !== countColor(old)) {
      this.countText.setProperty(prop.COLOR, countColor(s))
    }
    if (s.target !== old.target) this.targetText.setProperty(prop.TEXT, '/ ' + s.target)
  },

  onDestroy() {
    offKey()
    offGesture()
    if (KEEP_SCREEN_ON_MS > 0) resetPageBrightTime()
    this.clearHoldTimer()
    this.flush()
    if (this.vibrator) this.vibrator.stop()
    if (this.unsubscribe) this.unsubscribe()
  }
})
