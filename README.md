# Wird

A dhikr counter for the Amazfit GTR Mini (Zepp OS 2.0, API_LEVEL 2.0, round 416x416, one side button). English UI, works offline.

## Supported devices

**Amazfit GTR Mini only** (deviceSource 251; Zeus does not recognise 250, so it is left out). I don't have other watches, so the app is not built or tested for any other model.

## How it works

- The list screen shows the last dhikr, your dhikrs and Settings.
- Open a dhikr to get the counter. Only the **side button** counts (screen taps do nothing).
- Short press: +1 with a short vibration. Reaching the target completes a round: a long vibration, and the count turns green. The next press starts again at 1. "Today N" on the counter is the number of rounds of that dhikr completed today. Hold for 3 seconds to reset (two short pulses).
- Counts are saved per dhikr and survive closing the app.
- Swipe left or right to go back.
- Every button press is also logged for **statistics**. Tap "Statistics" on the list screen. Scroll down to go from completed rounds to the total number of dhikr. Both show numbers by day (last 7), week (last 6, starting Monday) and month (last 6), a breakdown per dhikr, and all-time numbers; the total part also shows streaks. Tap a bar to see that period. Resetting a counter or deleting a dhikr keeps its history.
- Erase the statistics in Settings on the watch (two taps). Daily details older than 400 days are removed; streaks and the all-time total stay.
- Add, edit and delete dhikrs in the **Zepp phone app** (the app's settings page). The list syncs to the watch when the app opens, and when it changes on the phone. If the phone is not connected, the watch keeps its stored list.

## Structure

| Path | What it does |
|------|--------------|
| `page/index.js` | List screen, asks the phone for the dhikr list |
| `page/counter.js` | Counter screen, side button, vibration, reset |
| `page/settings.js` | Settings screen on the watch: reset statistics |
| `page/stats.js` | Statistics screen |
| `lib/stats.js` | Day, week and month grouping |
| `lib/stats-storage.js` | Statistics log in local storage |
| `lib/counter-state.js` | Small observable state for the counter |
| `lib/dhikr-storage.js` | Dhikr list, last dhikr and per-dhikr counts in local storage |
| `lib/settings-storage.js` | `getSetting` / `setSetting` helper (no real settings yet) |
| `setting/index.js` | Phone settings page for editing the dhikr list |
| `app-side/index.js` | Phone side service, sends the list to the watch |

Dhikr shape: `{ id, name, target }`, target is a whole number from 1 to 9999.

## Local development

```
npm i -g @zeppos/zeus-cli
npm install
zeus login                              # once, with your Zepp account
zeus preview
```

`zeus preview` builds the app and shows a QR code. On your phone, turn on Developer Mode in the Zepp app (Profile, Settings, About, tap the Zepp icon 7 times), then use Scan to install the app on the watch. Run it again after each change. The phone settings page and the sync need the real phone and watch, so test them there.

## Deployment

```
zeus build
zeus prune --ip   # removes intermediate products, so the package isn't rebuilt for other watches
```

This creates the installable package in `dist/` (`.zab`). To release it, upload the package in the Zepp developer console (https://console.zepp.com) and submit it for review. Before a release, bump `version.code` and `version.name` in `app.json`.

The commands above come from the Zeus CLI and the Zepp developer docs and were not run here. Check `zeus --help` if one differs.

## Not confirmed on a device

- The side button reaches the app instead of the system.
- Counting works with the screen off (`KEEP_SCREEN_ON_MS` in `page/counter.js` keeps the screen lit, set it to 0 to disable).
- Phone-to-watch sync (ZML 2.0 plugins) and the phone settings page.

## Contributing

Anyone is welcome to contribute: open an issue or a pull request. Support for other models is especially welcome if you own one and can test on it. Please say in the PR which watch you tested on.
