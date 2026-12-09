import { createWidget, widget, align, text_style } from '@zos/ui'
import { px } from '@zos/utils'
import { push } from '@zos/router'

// Only the "Last dhikr" row navigates for now. No storage yet.

const LAST_DHIKR_PLACEHOLDER = { name: 'SubhanAllah', target: 33 }
const EMPTY_DHIKRS_TEXT = 'No dhikrs. Add them in the Zepp app.'

const COLOR_HEADER = 0x9e9e9e
const COLOR_ROW = 0x1e1e1e
const COLOR_ROW_PRESS = 0x383838

// Content is 280px wide and centered, which fits the round screen
// everywhere the list is visible when scrolled.
const CONTENT_X = 68
const CONTENT_W = 280
const ROW_H = 80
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

function row(y, label, onClick = () => {}) {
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
    color: 0xffffff,
    click_func: onClick
  })
}

Page({
  build() {
    // Section 1: Last dhikr
    header(70, 'Last dhikr')
    row(110, LAST_DHIKR_PLACEHOLDER.name, () => {
      push({
        url: 'page/counter',
        params: JSON.stringify(LAST_DHIKR_PLACEHOLDER)
      })
    })

    // Section 2: Dhikrs (empty state, the real list is empty for now)
    header(214, 'Dhikrs')
    createWidget(widget.TEXT, {
      x: px(CONTENT_X),
      y: px(254),
      w: px(CONTENT_W),
      h: px(100),
      text: EMPTY_DHIKRS_TEXT,
      text_size: px(28),
      color: 0xffffff,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text_style: text_style.WRAP
    })

    // Section 3: Settings
    header(378, 'Settings')
    row(418, 'Settings')

    // Bottom padding so the last row can scroll away from the circle edge.
    createWidget(widget.FILL_RECT, {
      x: px(0),
      y: px(498),
      w: px(416),
      h: px(80),
      color: 0x000000
    })
  }
})
