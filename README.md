# Wird

A dhikr counter for the Amazfit GTR Mini (Zepp OS 2.0, API_LEVEL 2.0, round 416x416, one side button). English UI, works offline.

## How it works

- The list screen shows the last dhikr, your dhikrs and Settings.
- Open a dhikr to get the counter. Only the **side button** counts (screen taps do nothing).
- Short press: +1 with a short vibration. Reaching the target gives a long vibration. Hold for 3 seconds to reset (two short pulses).
- Counts are saved per dhikr and survive closing the app.
- Swipe left or right to go back.
- Add, edit and delete dhikrs in the **Zepp phone app** (the app's settings page). The list syncs to the watch when the app opens, and when it changes on the phone. If the phone is not connected, the watch keeps its stored list.

## Structure

| Path | What it does |
|------|--------------|
| `page/index.js` | List screen, asks the phone for the dhikr list |
| `page/counter.js` | Counter screen, side button, vibration, reset |
| `page/settings.js` | Placeholder settings screen on the watch |
| `lib/counter-state.js` | Small observable state for the counter |
| `lib/dhikr-storage.js` | Dhikr list, last dhikr and per-dhikr counts in local storage |
| `lib/settings-storage.js` | `getSetting` / `setSetting` helper (no real settings yet) |
| `setting/index.js` | Phone settings page for editing the dhikr list |
| `app-side/index.js` | Phone side service, sends the list to the watch |

Dhikr shape: `{ id, name, target }`, target is a whole number from 1 to 9999.

## Run

```
npm i -g @zeppos/zeus-cli
npm install
npm i @zeppos/zml@0.0.22 --save-exact   # if not already in package.json
zeus preview
```

Scan the QR code with the Zepp app in Developer Mode (Profile, Settings, About, tap the Zepp icon 7 times, then use Scan).

## Not confirmed on a device

- The side button reaches the app instead of the system.
- Counting works with the screen off (`KEEP_SCREEN_ON_MS` in `page/counter.js` keeps the screen lit, set it to 0 to disable).
- Phone-to-watch sync (ZML 2.0 plugins) and the phone settings page.
