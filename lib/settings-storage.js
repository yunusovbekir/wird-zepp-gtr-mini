import { localStorage } from '@zos/storage'

// Generic settings store. Values are saved as JSON under "setting:<key>",
// so strings, numbers and booleans keep their type.
const PREFIX = 'setting:'

// Returns the saved value, or defaultValue if missing or unreadable.
export function getSetting(key, defaultValue) {
  try {
    const raw = localStorage.getItem(PREFIX + key, '')
    if (raw === '' || raw === undefined || raw === null) return defaultValue
    return JSON.parse(raw)
  } catch (e) {
    return defaultValue
  }
}

export function setSetting(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch (e) {
    console.log('setSetting failed', e)
  }
}
