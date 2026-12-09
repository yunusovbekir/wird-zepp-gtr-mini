import { localStorage } from '@zos/storage'

const KEY_COUNT = 'count'

// Returns the saved count, or 0 if it is missing or invalid.
export function loadCount() {
  try {
    const n = Number(localStorage.getItem(KEY_COUNT, 0))
    return Number.isInteger(n) && n >= 0 ? n : 0
  } catch (e) {
    return 0
  }
}

export function saveCount(count) {
  try {
    localStorage.setItem(KEY_COUNT, count)
  } catch (e) {
    console.log('saveCount failed', e)
  }
}
