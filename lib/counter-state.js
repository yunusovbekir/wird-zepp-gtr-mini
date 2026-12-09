// Single source of truth for the counter screen.
// Later tasks call setState() and the page re-renders through subscribe().

const state = {
  id: null,
  name: 'SubhanAllah',
  count: 0,
  target: 33
}

const listeners = []

export function getState() {
  return { ...state }
}

export function setState(patch) {
  Object.assign(state, patch)
  const snapshot = getState()
  listeners.forEach((fn) => fn(snapshot))
}

// Returns an unsubscribe function. Call it in onDestroy.
export function subscribe(fn) {
  listeners.push(fn)
  return () => {
    const i = listeners.indexOf(fn)
    if (i !== -1) listeners.splice(i, 1)
  }
}
