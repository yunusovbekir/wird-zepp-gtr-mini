import { createWidget, widget, align, text_style } from '@zos/ui'
import { px } from '@zos/utils'
import { push, replace } from '@zos/router'
import { BasePage } from '@zeppos/zml/base/base-page'
import { pagePlugin } from '@zeppos/zml/2.0/module/messaging/plugin/page'
import {
  getDhikrs,
  getLastDhikrId,
  setLastDhikrId,
  replaceDhikrs
} from '../lib/dhikr-storage'

BasePage.use(pagePlugin)

// How long to wait for the phone before giving up (milliseconds).
const SYNC_TIMEOUT_MS = 5000

const EMPTY_DHIKRS_TEXT = 'No dhikrs. Add them in the Zepp app.'
const NO_LAST_HINT = 'Open a dhikr below'

const COLOR_HEADER = 0x9e9e9e
const COLOR_ROW = 0x1e1e1e
const COLOR_ROW_PRESS = 0x383838

// Content is 280px wide and centered, which fits the round screen
// everywhere the list is visible when scrolled.
const CONTENT_X = 68
const CONTENT_W = 280
const ROW_H = 80
const ROW_GAP = 10
const HEADER_H = 40

function header(y, label) {
  createWidget(widget.TEXT, {
    x: px(CONTENT_X),
    y: px(y),
    w: px(CONTENT_W),
    h: px(HEADER_H),
    text: label,
    text_size: px(26),
    color: COLOR_HEADER,
    align_h: align.CENTER_H,
    align_v: align.CENTER_V
  })
}

function row(y, label, onClick = () => {}, color = 0xffffff) {
  createWidget(widget.BUTTON, {
    x: px(CONTENT_X),
    y: px(y),
    w: px(CONTENT_W),
    h: px(ROW_H),
    radius: px(40),
    normal_color: COLOR_ROW,
    press_color: COLOR_ROW_PRESS,
    text: label,
    text_size: px(34),
    color,
    click_func: onClick
  })
}

// Opening a dhikr makes it the last dhikr, then shows the counter.
function openDhikr(d) {
  setLastDhikrId(d.id)
  push({
    url: 'page/counter',
    params: JSON.stringify({ id: d.id, name: d.name, target: d.target })
  })
}

Page(
  BasePage({
  // Ask the phone for the list when the page opens. If the phone is not
  // connected the request fails and the stored list is kept, silently.
  onInit() {
    this.request({ type: 'GET_DHIKRS' }, { timeout: SYNC_TIMEOUT_MS })
      .then((data) => this.applyList(data && data.list))
      .catch(() => {})
  },

  // The phone pushes the list when it changes (side service this.call).
  onCall(data) {
    if (data && data.type === 'DHIKRS') this.applyList(data.list)
  },

  // Save the received list. Reopen this page only if something changed,
  // so the rows redraw without a loop.
  applyList(list) {
    if (!Array.isArray(list)) return
    if (replaceDhikrs(list)) replace({ url: 'page/index' })
  },

  // The list page is rebuilt when coming back from the counter,
  // so the "Last dhikr" row is read fresh each time.
  build() {
    const dhikrs = getDhikrs()
    const last = dhikrs.find((d) => d.id === getLastDhikrId())

    // Section 1: Last dhikr
    header(70, 'Last dhikr')
    if (last) {
      row(110, last.name, () => openDhikr(last))
    } else {
      row(110, NO_LAST_HINT, () => {}, COLOR_HEADER)
    }

    // Section 2: Dhikrs
    header(214, 'Dhikrs')
    let y = 254
    if (dhikrs.length === 0) {
      createWidget(widget.TEXT, {
        x: px(CONTENT_X),
        y: px(y),
        w: px(CONTENT_W),
        h: px(100),
        text: EMPTY_DHIKRS_TEXT,
        text_size: px(28),
        color: 0xffffff,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text_style: text_style.WRAP
      })
      y += 100
    } else {
      dhikrs.forEach((d) => {
        row(y, d.name, () => openDhikr(d))
        y += ROW_H + ROW_GAP
      })
    }

    // Section 3: Statistics and settings
    y += 24
    row(y, 'Statistics', () => push({ url: 'page/stats' }))
    y += ROW_H + 24
    header(y, 'Settings')
    row(y + HEADER_H, 'Settings', () => push({ url: 'page/settings' }))

    // Bottom padding so the last row can scroll away from the circle edge.
    createWidget(widget.FILL_RECT, {
      x: px(0),
      y: px(y + HEADER_H + ROW_H),
      w: px(416),
      h: px(80),
      color: 0x000000
    })
  }
}))
