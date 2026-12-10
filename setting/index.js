// Phone settings page (Zepp app). Edits the dhikr list.
// The list is stored in settingsStorage under "dhikrs" as a JSON string,
// with the same shape as the watch: [{ id, name, target }].
// Nothing is sent to the watch yet (task 12).

const KEY_DHIKRS = 'dhikrs'
const KEY_REV = 'ui:rev' // bumped to force a re-render (build runs on change)

const MAX_NAME_LENGTH = 30
const MIN_TARGET = 1
const MAX_TARGET = 9999

// Form draft lives in memory until Add / Save is pressed.
let draft = { editingId: null, name: '', target: '', error: '' }

function readList(storage) {
  try {
    const list = JSON.parse(storage.getItem(KEY_DHIKRS) || '[]')
    return Array.isArray(list) ? list : []
  } catch (e) {
    return []
  }
}

function writeList(storage, list) {
  storage.setItem(KEY_DHIKRS, JSON.stringify(list))
}

function rerender(storage) {
  storage.setItem(KEY_REV, String(Date.now()))
}

function newId() {
  return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

// Returns an error message, or '' if valid.
function validate(name, targetText) {
  if (!name) return 'Name is required.'
  if (name.length > MAX_NAME_LENGTH) {
    return 'Name must be ' + MAX_NAME_LENGTH + ' characters or fewer.'
  }
  // Latin only: printable ASCII.
  if (!/^[\x20-\x7E]+$/.test(name)) return 'Use Latin letters only.'
  if (!/^\d+$/.test(targetText)) return 'Target must be a whole number.'
  const target = Number(targetText)
  if (target < MIN_TARGET || target > MAX_TARGET) {
    return 'Target must be from ' + MIN_TARGET + ' to ' + MAX_TARGET + '.'
  }
  return ''
}

// Styles (plain CSS-like objects, camelCase).
const COLOR_TEXT = '#1f2933'
const COLOR_MUTED = '#6b7785'
const COLOR_BORDER = '#e3e7ec'
const COLOR_ACCENT = '#1976d2'
const COLOR_DANGER = '#c62828'

const STYLE_PAGE = { padding: '16px', maxWidth: '640px', margin: '0 auto' }
const STYLE_TITLE = { display: 'block', fontSize: '26px', fontWeight: '700', color: COLOR_TEXT }
const STYLE_SUBTITLE = { display: 'block', fontSize: '14px', color: COLOR_MUTED, marginTop: '4px' }
const STYLE_SECTION_TITLE = {
  display: 'block',
  fontSize: '13px',
  fontWeight: '600',
  color: COLOR_MUTED,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  margin: '24px 4px 8px'
}
const STYLE_CARD = {
  background: '#ffffff',
  border: '1px solid ' + COLOR_BORDER,
  borderRadius: '16px',
  padding: '14px 16px',
  marginBottom: '10px'
}
const STYLE_ROW = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between'
}
const STYLE_NAME = { display: 'block', fontSize: '17px', fontWeight: '600', color: COLOR_TEXT }
const STYLE_TARGET = { display: 'block', fontSize: '14px', color: COLOR_MUTED, marginTop: '2px' }
const STYLE_ACTIONS = { display: 'flex' }
const STYLE_BTN = { borderRadius: '20px', marginLeft: '8px', fontSize: '14px' }
const STYLE_BTN_DANGER = {
  ...STYLE_BTN,
  background: '#fdecea',
  color: COLOR_DANGER
}
const STYLE_BTN_PRIMARY = {
  display: 'block',
  width: '100%',
  height: '48px',
  borderRadius: '12px',
  marginTop: '16px',
  fontSize: '16px',
  fontWeight: '600',
  background: COLOR_ACCENT,
  color: '#ffffff'
}
const STYLE_BTN_CANCEL = {
  display: 'block',
  width: '100%',
  height: '48px',
  borderRadius: '12px',
  marginTop: '8px',
  fontSize: '16px',
  background: '#eef1f4',
  color: COLOR_TEXT
}
const STYLE_ERROR = {
  display: 'block',
  fontSize: '14px',
  fontWeight: '600',
  color: COLOR_DANGER,
  background: '#fdecea',
  borderRadius: '10px',
  padding: '8px 12px',
  marginTop: '8px'
}
const STYLE_EMPTY = {
  ...STYLE_CARD,
  display: 'block',
  textAlign: 'center',
  color: COLOR_MUTED,
  fontSize: '15px'
}
// Each input sits in its own bordered box so it reads as a field.
const STYLE_FIELD = {
  border: '1px solid #c9d1da',
  borderRadius: '12px',
  background: '#f7f9fb',
  padding: '10px 14px',
  marginBottom: '12px'
}
const STYLE_LABEL = {
  display: 'block',
  fontSize: '12px',
  fontWeight: '600',
  color: COLOR_MUTED,
  textTransform: 'uppercase',
  letterSpacing: '0.04em'
}
const STYLE_VALUE = {
  display: 'block',
  fontSize: '17px',
  color: COLOR_TEXT,
  minHeight: '24px',
  marginTop: '4px'
}
const STYLE_PLACEHOLDER = { ...STYLE_VALUE, color: '#9aa5b1' }

// Tapping a TextInput opens the Zepp app's own input popup. The tappable
// part is its label, so the label shows the current value (or a hint).
function field(storage, { caption, hint, key }) {
  const value = draft[key]
  return View({ style: STYLE_FIELD }, [
    Text({ style: STYLE_LABEL }, caption),
    TextInput({
      label: value || hint,
      labelStyle: value ? STYLE_VALUE : STYLE_PLACEHOLDER,
      subStyle: { display: 'none' },
      value,
      onChange: (next) => {
        draft[key] = next
        draft.error = ''
        rerender(storage) // redraw so the new value shows in the field
      }
    })
  ])
}

function clearDraft() {
  draft = { editingId: null, name: '', target: '', error: '' }
}

AppSettingsPage({
  build(props) {
    const storage = props.settingsStorage
    const list = readList(storage)
    const editing = draft.editingId !== null

    const rows = list.map((d) =>
      View({ style: { ...STYLE_CARD, ...STYLE_ROW } }, [
        View({}, [
          Text({ style: STYLE_NAME }, d.name),
          Text({ style: STYLE_TARGET }, 'Target: ' + d.target)
        ]),
        View({ style: STYLE_ACTIONS }, [
          Button({
            label: 'Edit',
            style: STYLE_BTN,
            onClick: () => {
              draft = {
                editingId: d.id,
                name: d.name,
                target: String(d.target),
                error: ''
              }
              rerender(storage)
            }
          }),
          Button({
            label: 'Delete',
            style: STYLE_BTN_DANGER,
            onClick: () => {
              writeList(
                storage,
                readList(storage).filter((x) => x.id !== d.id)
              )
              if (draft.editingId === d.id) clearDraft()
            }
          })
        ])
      ])
    )

    const form = View({ style: STYLE_CARD }, [
      field(storage, { caption: 'Name', hint: 'Tap to enter a name', key: 'name' }),
      field(storage, {
        caption: 'Target (1-9999)',
        hint: 'Tap to enter a number',
        key: 'target'
      }),
      draft.error ? Text({ style: STYLE_ERROR }, draft.error) : null,
      Button({
        label: editing ? 'Save changes' : 'Add dhikr',
        style: STYLE_BTN_PRIMARY,
        onClick: () => {
          const name = String(draft.name).trim()
          const targetText = String(draft.target).trim()
          const error = validate(name, targetText)
          if (error) {
            draft.error = error
            rerender(storage)
            return
          }
          const target = Number(targetText)
          const current = readList(storage)
          if (editing) {
            writeList(
              storage,
              current.map((x) =>
                x.id === draft.editingId ? { id: x.id, name, target } : x
              )
            )
          } else {
            current.push({ id: newId(), name, target })
            writeList(storage, current)
          }
          clearDraft()
          rerender(storage)
        }
      }),
      editing
        ? Button({
            label: 'Cancel',
            style: STYLE_BTN_CANCEL,
            onClick: () => {
              clearDraft()
              rerender(storage)
            }
          })
        : null
    ].filter(Boolean))

    return View({ style: STYLE_PAGE }, [
      Text({ style: STYLE_TITLE }, 'Wird'),
      Text({ style: STYLE_SUBTITLE }, 'Your dhikrs, shown on the watch.'),
      Text({ style: STYLE_SECTION_TITLE }, 'Dhikrs'),
      ...(rows.length ? rows : [Text({ style: STYLE_EMPTY }, 'No dhikrs yet. Add one below.')]),
      Text({ style: STYLE_SECTION_TITLE }, editing ? 'Edit dhikr' : 'Add dhikr'),
      form
    ])
  }
})
