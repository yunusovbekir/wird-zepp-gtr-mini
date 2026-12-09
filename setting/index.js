// Phone settings page (Zepp app). Edits the dhikr list.
// The list is stored in settingsStorage under "dhikrs" as a JSON string,
// with the same shape as the watch: [{ id, name, target }].
// Nothing is sent to the watch yet (task 12).

const KEY_DHIKRS = 'dhikrs'
const KEY_REV = 'ui:rev' // bumped to force a re-render (build runs on change)

const MAX_NAME_LENGTH = 30
const MIN_TARGET = 1
const MAX_TARGET = 9999

// Form draft lives in memory. TextInput onChange only updates it, so typing
// does not re-render the page and steal focus.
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

function clearDraft() {
  draft = { editingId: null, name: '', target: '', error: '' }
}

AppSettingsPage({
  build(props) {
    const storage = props.settingsStorage
    const list = readList(storage)
    const editing = draft.editingId !== null

    const rows = list.map((d) =>
      Section({ title: d.name, description: 'Target: ' + d.target }, [
        Button({
          label: 'Edit',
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
          onClick: () => {
            writeList(
              storage,
              readList(storage).filter((x) => x.id !== d.id)
            )
            if (draft.editingId === d.id) clearDraft()
          }
        })
      ])
    )

    const form = Section(
      { title: editing ? 'Edit dhikr' : 'Add dhikr' },
      [
        TextInput({
          label: 'Name',
          placeholder: 'e.g. SubhanAllah',
          value: draft.name,
          onChange: (value) => {
            draft.name = value
          }
        }),
        TextInput({
          label: 'Target (1-9999)',
          placeholder: '33',
          value: draft.target,
          onChange: (value) => {
            draft.target = value
          }
        }),
        draft.error ? Text({ bold: true }, draft.error) : null,
        Button({
          label: editing ? 'Save changes' : 'Add',
          color: 'primary',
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
              onClick: () => {
                clearDraft()
                rerender(storage)
              }
            })
          : null
      ].filter(Boolean)
    )

    return Section({}, [
      Section({ title: 'Dhikrs' }, rows.length ? rows : [Text({}, 'No dhikrs yet.')]),
      form
    ])
  }
})
