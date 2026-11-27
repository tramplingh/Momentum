# Momentum

A personal Android app for building habits and procrastinating less. Built with Expo (React Native + TypeScript).

## Features

- **Today:** morning, afternoon and evening routines made of tiny habits. Check them off, keep streaks, and tap **▶ 2 min** on any habit to just start it.
- **Your one thing:** the task you picked during last night's check-in shows at the top of Today with a "start for 2 minutes" button.
- **Focus:** a Pomodoro-style timer with a *2-minute starter* mode ("I'm in the zone, make it 25 min"), breaks, and a log of focus time.
- **Tasks:** break a big, scary task into tiny steps. The next step is always shown front and centre with a 2-minute start button.
- **Reflect:** a 1-minute evening check-in covering mood, one win, what got in the way, and tomorrow's one thing. It also spots your most common blockers and suggests a fix.
- **Progress:** 7-day habit rate, focus minutes chart, streaks and a 5-week calendar for each habit.
- **Smart reminders:** notifications when each routine starts, plus a gentle nudge only if you haven't finished that routine. There's an evening check-in reminder that's skipped if you've already reflected. You can adjust everything in ⚙️ Settings.

All data stays on your phone (AsyncStorage). There are no accounts and no servers.

## Install on your phone

Every push to `main` runs the **Build Android APK** GitHub Action:

1. On your phone, open the repo's **Releases** page on GitHub and download `app-release.apk` from the latest build.
2. Open it. Android will ask you to allow installs from your browser or Files app. Allow it.
3. To update later, install the newer APK the same way. Your data is kept.

You can also start a build manually from **Actions → Build Android APK → Run workflow**.

> Release builds are signed with the Expo template's standard debug key. That's fine for personal sideloading, and it means each new APK installs over the old one. Before publishing to the Play Store, switch to your own signing key.

## Develop locally

```bash
npm install
npx expo start          # then press "w" for a web preview
npm run typecheck
```

To run on a phone during development, use `npx expo run:android` with a USB-connected device and Android Studio installed. Alternatively, push to GitHub and install the built APK.

## Project layout

```
src/app/                Expo Router screens
  (tabs)/               Today, Focus, Tasks, Reflect, Progress
  habit/[id].tsx        add/edit habit
  task/[id].tsx         task breakdown
  settings.tsx          reminders & timer settings
src/lib/store.ts        all app state (zustand, persisted)
src/lib/notifications.ts  reminder scheduling
src/lib/timer.ts        focus timer logic
src/components/ui.tsx   shared UI components
```
