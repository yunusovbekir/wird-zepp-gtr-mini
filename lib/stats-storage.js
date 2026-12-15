import { localStorage } from '@zos/storage'
import { dayNumber, monthIndex } from './stats'

// Local storage cannot list its keys, so the months with data are kept in an
// index. Each month is one entry with all its days, so a month tab reads a
// few entries instead of one per day, and a save rewrites only one month.
const KEY_MONTHS = 'stats:months' // [monthIndex, ...]
const KEY_NAMES = 'stats:names' // { dhikrId: name }, survives dhikr deletion
const KEY_META = 'stats:meta' // { total, rounds, streak, best, lastDay }
const MONTH_PREFIX = 'stats:m:' // { day: { c: { dhikrId: count }, r: { dhikrId: rounds } } }

// Older versions kept one entry per day. They are moved into months once.
const OLD_DAYS = 'stats:days'
const OLD_DAY_PREFIX = 'stats:day:'
const OLD_ROUNDS_PREFIX = 'stats:rounds:'

// Months that ended before this many days ago are removed.
// "All time" and streaks are kept.
const KEEP_DAYS = 400

const EMPTY_META = { total: 0, rounds: 0, streak: 0, best: 0, lastDay: 0 }

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key, '')
    return raw ? JSON.parse(raw) : fallback
  } catch (e) {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.log('stats write failed', key, e)
  }
}

function remove(key) {
  try {
    localStorage.removeItem(key)
  } catch (e) {
    write(key, null)
  }
}

let migrated = false

function migrate() {
  if (migrated) return
  migrated = true
  const old = read(OLD_DAYS, null)
  if (!Array.isArray(old)) return

  const months = {}
  old.forEach((day) => {
    const index = monthIndex(day)
    if (!months[index]) months[index] = {}
    months[index][day] = {
      c: read(OLD_DAY_PREFIX + day, null) || {},
      r: read(OLD_ROUNDS_PREFIX + day, null) || {}
    }
  })
  const indexes = Object.keys(months).map(Number).sort((a, b) => a - b)
  indexes.forEach((index) => write(MONTH_PREFIX + index, months[index]))
  write(KEY_MONTHS, indexes)
  old.forEach((day) => {
    remove(OLD_DAY_PREFIX + day)
    remove(OLD_ROUNDS_PREFIX + day)
  })
  remove(OLD_DAYS)
}

function getMonthList() {
  const list = read(KEY_MONTHS, [])
  return Array.isArray(list) ? list : []
}

// All days of one month: { day: { c, r } }. `index` is from monthIndex().
export function getMonth(index) {
  migrate()
  return read(MONTH_PREFIX + index, null) || {}
}

// Rounds of this dhikr completed on that day.
export function getRoundsOn(day, id) {
  const entry = getMonth(monthIndex(day))[day]
  return (entry && entry.r[id]) || 0
}

export function getNames() {
  return read(KEY_NAMES, null) || {}
}

export function getMeta() {
  return { ...EMPTY_META, ...read(KEY_META, null) }
}

// Presses are kept in memory and written later by flushStats(), so a button
// press does not wait for the storage. Shape: { day, counts, rounds, names,
// presses, roundsDone } for one day.
let pending = null

// Adds one dhikr to today, and one round if this press completed it.
// Memory only: call flushStats() to save.
export function logDhikr(id, name, roundDone, now = new Date()) {
  const day = dayNumber(now)
  // The date changed since the last press: save yesterday's first.
  if (pending && pending.day !== day) flushStats()
  if (!pending) {
    pending = { day, counts: {}, rounds: {}, names: {}, presses: 0, roundsDone: 0 }
  }
  pending.counts[id] = (pending.counts[id] || 0) + 1
  pending.names[id] = name
  pending.presses += 1
  if (roundDone) {
    pending.rounds[id] = (pending.rounds[id] || 0) + 1
    pending.roundsDone += 1
  }
}

// Writes the pending presses to storage. Does nothing if there are none.
export function flushStats() {
  if (!pending) return
  migrate()
  const p = pending
  pending = null
  const today = p.day
  const index = monthIndex(today)

  const month = read(MONTH_PREFIX + index, null) || {}
  const entry = month[today] || { c: {}, r: {} }
  Object.keys(p.counts).forEach((id) => {
    entry.c[id] = (entry.c[id] || 0) + p.counts[id]
  })
  Object.keys(p.rounds).forEach((id) => {
    entry.r[id] = (entry.r[id] || 0) + p.rounds[id]
  })
  month[today] = entry
  write(MONTH_PREFIX + index, month)

  const months = getMonthList()
  if (months.indexOf(index) === -1) {
    const oldest = monthIndex(today - KEEP_DAYS)
    months.filter((m) => m < oldest).forEach((m) => remove(MONTH_PREFIX + m))
    write(KEY_MONTHS, months.filter((m) => m >= oldest).concat(index))
  }

  const names = getNames()
  let namesChanged = false
  Object.keys(p.names).forEach((id) => {
    if (names[id] !== p.names[id]) {
      names[id] = p.names[id]
      namesChanged = true
    }
  })
  if (namesChanged) write(KEY_NAMES, names)

  const meta = getMeta()
  meta.total += p.presses
  meta.rounds += p.roundsDone
  // A date in the past (clock or time zone change) leaves the streak alone.
  if (today > meta.lastDay) {
    meta.streak = meta.lastDay === today - 1 ? meta.streak + 1 : 1
    meta.best = Math.max(meta.best, meta.streak)
    meta.lastDay = today
  }
  write(KEY_META, meta)
}

// Removes all history. Dhikrs and their current counts are not touched.
export function resetStats() {
  pending = null
  migrate()
  getMonthList().forEach((m) => remove(MONTH_PREFIX + m))
  remove(KEY_MONTHS)
  remove(KEY_NAMES)
  remove(KEY_META)
}
