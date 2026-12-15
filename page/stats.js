import { createWidget, deleteWidget, widget, align, event } from '@zos/ui'
import { px } from '@zos/utils'
import { back } from '@zos/router'
import {
  onGesture,
  offGesture,
  GESTURE_LEFT,
  GESTURE_RIGHT
} from '@zos/interaction'
import {
  BARS,
  dayNumber,
  monthIndex,
  getPeriods,
  barLabel,
  periodTitle,
  summarize,
  liveStreak,
  formatCount
} from '../lib/stats'
import { flushStats, getMonth, getNames, getMeta } from '../lib/stats-storage'
import { getDhikrs } from '../lib/dhikr-storage'

const MODES = [
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' }
]

const COLOR_TEXT = 0xffffff
const COLOR_MUTED = 0x9e9e9e
const COLOR_ACCENT = 0x4caf50
const COLOR_ACCENT_DIM = 0x24502a
const COLOR_PILL = 0x1e1e1e
const COLOR_PILL_PRESS = 0x383838

// The page has two parts, one below the other: completed rounds first, then
// the total number of dhikr. Both follow the same tab and bar.
const SECTIONS = {
  rounds: { label: 'Rounds', kind: 'r', empty: 'No rounds here yet' },
  total: { label: 'Total dhikr', kind: 'c', empty: 'No dhikr here yet' }
}
const SCREEN_H = 416

// Chart area. It stays inside the round screen.
const CHART_X = 72
const CHART_W = 272
// From the top of a part to the top of its bars.
const BAR_OFFSET = 160
const BAR_H = 92
const LABEL_H = 34

// Every widget is remembered, so a redraw can remove the old ones.
let made = []

function make(type, props) {
  const w = createWidget(type, props)
  made.push(w)
  return w
}

function text(x, y, w, h, value, size, color, alignH = align.CENTER_H) {
  return make(widget.TEXT, {
    x: px(x),
    y: px(y),
    w: px(w),
    h: px(h),
    text: value,
    text_size: px(size),
    color,
    align_h: alignH,
    align_v: align.CENTER_V
  })
}

function rect(x, y, w, h, color, radius = 0) {
  return make(widget.FILL_RECT, {
    x: px(x),
    y: px(y),
    w: px(w),
    h: px(h),
    radius: px(radius),
    color
  })
}

Page({
  onInit() {
    this.mode = 'day'
    this.ago = 0
    this.months = {}
    made = []
  },

  build() {
    flushStats()
    this.draw()

    // Swipe left or right goes back to the list (same as the other pages).
    onGesture({
      callback: (e) => {
        if (e === GESTURE_LEFT || e === GESTURE_RIGHT) {
          back()
          return true
        }
        return false
      }
    })
  },

  // Draws everything for the current tab and bar. The new widgets are made
  // before the old ones are removed, so the page never gets shorter in
  // between and keeps its scroll position.
  draw() {
    const old = made
    made = []
    const mode = this.mode
    const today = dayNumber()
    const periods = getPeriods(mode, today)
    // One month is read once and kept while the page is open.
    const getEntry = (day) => {
      if (day > today) return undefined
      const index = monthIndex(day)
      if (!this.months[index]) this.months[index] = getMonth(index)
      return this.months[index][day]
    }

    this.buildTabs()
    let y = this.buildSection('rounds', 100, periods, getEntry)
    y = this.buildCards(y, [['All time', getMeta().rounds, 'rounds']])

    // The second part starts at least one screen down, so it gets its own.
    const totalTop = Math.max(y + 40, SCREEN_H)
    y = this.buildSection('total', totalTop + 60, periods, getEntry)
    const meta = getMeta()
    y = this.buildCards(y, [
      ['Streak', liveStreak(meta, today), 'days in a row'],
      ['Best streak', meta.best, 'days'],
      ['All time', meta.total, 'dhikr']
    ])

    // Bottom padding so the last line can scroll away from the circle edge.
    rect(0, y, 416, 100, 0x000000)

    old.forEach((w) => deleteWidget(w))
  },

  // A tap changes the selection. The redraw waits until the tap is over,
  // because the tapped widget is removed by it.
  select(mode, ago) {
    this.mode = mode
    this.ago = ago
    setTimeout(() => this.draw(), 0)
  },

  buildTabs() {
    MODES.forEach((m, i) => {
      const active = m.id === this.mode
      make(widget.BUTTON, {
        x: px(84 + i * 84),
        y: px(44),
        w: px(80),
        h: px(52),
        radius: px(26),
        normal_color: active ? COLOR_ACCENT : COLOR_PILL,
        press_color: active ? COLOR_ACCENT : COLOR_PILL_PRESS,
        text: m.label,
        text_size: px(26),
        color: active ? 0x000000 : COLOR_TEXT,
        click_func: () => {
          if (!active) this.select(m.id, 0)
        }
      })
    })
  },

  // Summary, chart and breakdown of one part. Returns where it ends.
  buildSection(id, top, periods, getEntry) {
    const sums = periods.map((p) => summarize(p, getEntry, SECTIONS[id].kind))
    const selected = periods.findIndex((p) => p.ago === this.ago)
    const barTop = top + BAR_OFFSET

    text(68, top, 280, 30, SECTIONS[id].label, 24, COLOR_ACCENT)
    this.buildSummary(top + 30, periods[selected], sums[selected], sums[selected - 1])
    // The first period is only for comparison, it has no bar.
    this.buildChart(barTop, periods.slice(1), sums.slice(1))
    return this.buildBreakdown(id, sums[selected], barTop + BAR_H + LABEL_H + 20)
  },

  // Big number for the selected bar, plus one line of context.
  buildSummary(top, p, sum, previous) {
    text(68, top, 280, 34, periodTitle(this.mode, p), 28, COLOR_MUTED)
    text(68, top + 32, 280, 66, formatCount(sum.total), 60, COLOR_TEXT)

    let line
    let color = COLOR_MUTED
    if (p.ago === 0) {
      // The current period is not over, so show the previous one as the aim.
      const name = { day: 'Yesterday', week: 'Last week', month: 'Last month' }
      line = name[this.mode] + ': ' + formatCount(previous.total)
      if (previous.total > 0 && sum.total > previous.total) {
        line = 'Above ' + name[this.mode].toLowerCase() + ' (' +
          formatCount(previous.total) + ')'
        color = COLOR_ACCENT
      }
    } else {
      const diff = sum.total - previous.total
      line = (diff > 0 ? '+' : '') + formatCount(diff) + ' vs before'
      if (diff > 0) color = COLOR_ACCENT
    }
    text(58, top + 98, 300, 30, line, 24, color)
  },

  // Tap a column to see that day, week or month.
  buildChart(barTop, periods, sums) {
    const max = Math.max(1, ...sums.map((s) => s.total))
    const column = CHART_W / periods.length
    const barW = Math.floor(column) - 12

    periods.forEach((p, i) => {
      const x = Math.round(CHART_X + i * column)
      const active = p.ago === this.ago
      const total = sums[i].total
      // Empty periods keep a small stub so the column is still visible.
      const h = total ? Math.max(10, Math.round((total / max) * BAR_H)) : 4

      // The black column is the touch target, taller and wider than the bar.
      const widgets = [
        rect(x, barTop, Math.floor(column), BAR_H + LABEL_H, 0x000000),
        rect(
          x + 6,
          barTop + BAR_H - h,
          barW,
          h,
          active ? COLOR_ACCENT : COLOR_ACCENT_DIM,
          Math.min(8, h / 2)
        ),
        text(
          x,
          barTop + BAR_H + 2,
          Math.floor(column),
          LABEL_H - 2,
          barLabel(this.mode, p),
          22,
          active ? COLOR_TEXT : COLOR_MUTED
        )
      ]
      widgets.forEach((w) =>
        w.addEventListener(event.CLICK_UP, () => {
          if (!active) this.select(this.mode, p.ago)
        })
      )
    })
  },

  // Which dhikrs make up the selected total, biggest first.
  buildBreakdown(section, sum, top) {
    let y = top
    const ids = Object.keys(sum.byId).sort((a, b) => sum.byId[b] - sum.byId[a])

    if (ids.length === 0) {
      text(68, y, 280, 40, SECTIONS[section].empty, 26, COLOR_MUTED)
      return y + 56
    }

    if (this.mode !== 'day') {
      const average = Math.round(sum.total / sum.activeDays)
      const unit = sum.activeDays === 1 ? ' active day' : ' active days'
      text(58, y, 300, 30, sum.activeDays + unit, 24, COLOR_MUTED)
      text(58, y + 30, 300, 30, formatCount(average) + ' per active day', 24, COLOR_MUTED)
      y += 76
    }

    // Current names first, saved names for dhikrs that were deleted.
    const names = getNames()
    getDhikrs().forEach((d) => {
      names[d.id] = d.name
    })

    const top1 = sum.byId[ids[0]]
    ids.forEach((id) => {
      text(68, y, 188, 36, names[id] || 'Deleted', 28, COLOR_TEXT, align.LEFT)
      text(256, y, 92, 36, formatCount(sum.byId[id]), 28, COLOR_TEXT, align.RIGHT)
      rect(68, y + 42, 280, 8, COLOR_PILL, 4)
      rect(68, y + 42, Math.max(8, Math.round((sum.byId[id] / top1) * 280)), 8, COLOR_ACCENT, 4)
      y += 68
    })
    return y + 8
  },

  buildCards(top, rows) {
    let y = top
    rows.forEach(([label, value, unit]) => {
      rect(68, y, 280, 104, COLOR_PILL, 28)
      text(68, y + 8, 280, 28, label, 22, COLOR_MUTED)
      text(68, y + 36, 280, 40, formatCount(value), 36, COLOR_TEXT)
      text(68, y + 74, 280, 24, unit, 20, COLOR_MUTED)
      y += 114
    })
    return y
  },

  onDestroy() {
    offGesture()
  }
})
