import { localStorage } from '@zos/storage'

// Dhikr shape: { id: string, name: string, target: positive integer }
// All values are stored as strings in local storage.

const KEY_DHIKRS = 'dhikrs'
const KEY_LAST_ID = 'lastDhikrId'
const COUNT_PREFIX = 'count:'

function isDhikr(d) {
  return (
    d &&
    typeof d.id === 'string' &&
    d.id !== '' &&
    typeof d.name === 'string' &&
    Number.isInteger(d.target) &&
    d.target > 0
  )
}

// Returns the saved list, or [] if missing or invalid.
export function getDhikrs() {
  try {
    const raw = localStorage.getItem(KEY_DHIKRS, '[]')
    const list = JSON.parse(raw)
    return Array.isArray(list) ? list.filter(isDhikr) : []
  } catch (e) {
    return []
  }
}

export function saveDhikrs(list) {
  try {
    localStorage.setItem(KEY_DHIKRS, JSON.stringify(list.filter(isDhikr)))
  } catch (e) {
    console.log('saveDhikrs failed', e)
  }
}

// Returns the last opened dhikr id, or null if none was used yet.
export function getLastDhikrId() {
  try {
    const id = localStorage.getItem(KEY_LAST_ID, '')
    return id ? String(id) : null
  } catch (e) {
    return null
  }
}

export function setLastDhikrId(id) {
  try {
    localStorage.setItem(KEY_LAST_ID, String(id))
  } catch (e) {
    console.log('setLastDhikrId failed', e)
  }
}

// Count is saved per dhikr id.
export function getDhikrCount(id) {
  try {
    const n = Number(localStorage.getItem(COUNT_PREFIX + id, 0))
    return Number.isInteger(n) && n >= 0 ? n : 0
  } catch (e) {
    return 0
  }
}

export function setDhikrCount(id, count) {
  try {
    localStorage.setItem(COUNT_PREFIX + id, count)
  } catch (e) {
    console.log('setDhikrCount failed', e)
  }
}

function removeKey(key, fallback) {
  try {
    localStorage.removeItem(key)
  } catch (e) {
    try {
      localStorage.setItem(key, fallback)
    } catch (e2) {
      console.log('removeKey failed', e2)
    }
  }
}

// Replaces the stored list with the one received from the phone.
// Keeps counts for ids that still exist, drops counts for deleted ids,
// and clears the last dhikr if it was deleted.
// Returns true if the stored list changed.
export function replaceDhikrs(list) {
  const next = Array.isArray(list) ? list.filter(isDhikr) : []
  const prev = getDhikrs()
  if (JSON.stringify(prev) === JSON.stringify(next)) return false

  const exists = (id) => next.some((d) => d.id === id)
  prev.forEach((d) => {
    if (!exists(d.id)) removeKey(COUNT_PREFIX + d.id, '0')
  })
  const last = getLastDhikrId()
  if (last && !exists(last)) removeKey(KEY_LAST_ID, '')

  saveDhikrs(next)
  return true
}
