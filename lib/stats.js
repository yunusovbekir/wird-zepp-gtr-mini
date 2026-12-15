// Pure date and grouping logic for the statistics. No storage or UI here.
// A "day" is a whole number: days since 1970-01-01 of the local calendar date.

const DAY_MS = 24 * 60 * 60 * 1000

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
]

// How many bars the chart shows in each mode.
export const BARS = { day: 7, week: 6, month: 6 }

export function dayNumber(date = new Date()) {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS
  )
}

function parts(day) {
  const d = new Date(day * DAY_MS)
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() }
}

// A number for each calendar month, counting up by one.
export function monthIndex(day) {
  const { y, m } = parts(day)
  return y * 12 + m
}

// 0 = Monday ... 6 = Sunday (day 0 was a Thursday).
function weekday(day) {
  return (day + 3) % 7
}

function monthStart(y, m) {
  return Math.floor(Date.UTC(y, m, 1) / DAY_MS)
}

// The period that is `ago` days, weeks (from Monday) or months before today.
function period(mode, today, ago) {
  if (mode === 'month') {
    const { y, m } = parts(today)
    return { start: monthStart(y, m - ago), end: monthStart(y, m - ago + 1) - 1 }
  }
  if (mode === 'week') {
    const start = today - weekday(today) - 7 * ago
    return { start, end: start + 6 }
  }
  return { start: today - ago, end: today - ago }
}

// Oldest first. Has one more period than there are bars, so that the oldest
// bar also has a previous period to compare with.
export function getPeriods(mode, today) {
  const list = []
  for (let ago = BARS[mode]; ago >= 0; ago--) {
    list.push({ ...period(mode, today, ago), ago })
  }
  return list
}

// Short label under a bar.
export function barLabel(mode, p) {
  if (mode === 'day') return WEEKDAYS[weekday(p.start)].slice(0, 2)
  if (mode === 'week') return String(parts(p.start).d)
  return MONTHS[parts(p.start).m]
}

function shortDate(day) {
  const { m, d } = parts(day)
  return d + ' ' + MONTHS[m]
}

export function periodTitle(mode, p) {
  if (mode === 'day') {
    if (p.ago === 0) return 'Today'
    if (p.ago === 1) return 'Yesterday'
    return WEEKDAYS[weekday(p.start)] + ' ' + shortDate(p.start)
  }
  if (mode === 'week') {
    if (p.ago === 0) return 'This week'
    if (p.ago === 1) return 'Last week'
    return shortDate(p.start) + ' - ' + shortDate(p.end)
  }
  if (p.ago === 0) return 'This month'
  const { y, m } = parts(p.start)
  return MONTHS[m] + ' ' + y
}

// kind is 'c' (dhikr counts) or 'r' (completed rounds).
// getEntry(day) returns { c, r } for a day, or nothing if it has no data.
export function summarize(p, getEntry, kind) {
  const byId = {}
  let total = 0
  let activeDays = 0
  for (let day = p.start; day <= p.end; day++) {
    const entry = getEntry(day)
    const counts = entry && entry[kind]
    if (!counts) continue
    let dayTotal = 0
    Object.keys(counts).forEach((id) => {
      byId[id] = (byId[id] || 0) + counts[id]
      dayTotal += counts[id]
    })
    total += dayTotal
    if (dayTotal > 0) activeDays += 1
  }
  return { total, activeDays, byId }
}

// The streak is still alive if there was a dhikr today or yesterday.
export function liveStreak(meta, today) {
  return meta.lastDay >= today - 1 ? meta.streak : 0
}

// 12345 -> "12,345"
export function formatCount(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}
