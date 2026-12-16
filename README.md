# Stroll

Walk, run, ride, swim. Every move counts. Stroll is a multi-sport activity tracker with a game layer: daily challenges, quests, streaks, XP levels and badges, plus animated illustrations that move while you do and sit down to rest when you stop.

Built with Expo SDK 58, Expo Router and React Native Reanimated.

The look is liquid glass over Stroll's park scene: on iOS 26 it uses Apple's Liquid Glass through `expo-glass-effect`; on Android, older iOS and the web it is frosted glass (`expo-blur` blurring each screen's backdrop, a light sheen and a bright rim), see `src/components/glass.tsx`.

## What's in the app

| Screen | What it does |
| --- | --- |
| Welcome | Shows the four sports, asks your name, then asks for step counter, location and notification access |
| Home | Today's daily challenge, stats (steps, calories, heart rate), recent activity with route maps, and a banner while a workout is running |
| Start (centre button) | Pick Walk, Run, Cycle or Swim, or jump into today's challenge |
| Live workout | One layout per sport. **Walk**: steps, goal bar and interval coaching for the challenge. **Run**: pace, cadence and splits per km. **Cycle**: speed gauge, average speed and climb. **Swim**: a big **+1 lap** button and pace per 100 m. The animation slows to a rest pose when you pause or stand still |
| Summary | Route map, the sport's stats and the rewards earned (XP, quests, badges, streak, level-ups), with confetti |
| Daily challenge | Progress gauge, the rounds of an interval session, and the next two days' challenges |
| Workout details | Monthly totals per sport, planned workouts, history |
| Plan a workout | Sport, name, day and time. Stroll sends a reminder 10 minutes before |
| Activity | Week / month / year active minutes, daily steps, heart rate from Health Connect, all workouts |
| Quests | Level and XP, streak week, daily and weekly quests, 8 badges |
| Profile | Lifetime stats, account status, Health Connect, settings (name, goal, reminders, GPS routes, pool length, stride, weight), reset |

### Where the numbers come from

- **Steps** (walks and runs): the phone's step counter through `expo-sensors` (`Pedometer.watchStepCount`).
- **Whole-day steps**, so walking without the app open still counts: on iOS, the last 7 days from Core Motion; on Android, from **Health Connect** (`react-native-health-connect` 5.2). A day's total is the higher of the phone's count and Stroll's own workouts, so nothing counts twice.
- **Maps**: real street maps with MapLibre (`@maplibre/maplibre-react-native`) and OpenFreeMap's free vector tiles (no API key), in a Stroll-coloured version of the Positron style (`src/constants/map-style.json`). The workout summary shows the route on it, and the live map follows you. Small thumbnails, the web build, and any map that can't load (no internet) use the drawn route instead.
- **Routes, distance, speed, climb** (walk, run, cycle): GPS through `expo-location`. It keeps recording with the screen off, using a foreground-service notification on Android and background location on iOS. Fixes that are less accurate than 35 m, or imply more than 108 km/h, are dropped. Turn routes off in Profile to use step-based distance instead.
- **Heart rate**: read from Health Connect (Android) for the workout's time window, when a watch or band saves it there. iOS has no heart-rate source yet.
- **Swim laps**: a phone can't track laps in the water, so you tap **+1 lap** at each wall. Distance is laps × the pool length set in Profile (25, 33 or 50 m).
- **Calories**: MET for the sport × body weight × time (walk 3.5, run 9.8, cycle 7.5, swim 8.0).
- **Demo mode**: on the web or a simulator, or when access is refused, movement is simulated and the screen says so. A fast-forward button speeds it up.

### Rules

- XP: 1 per 10 steps, 25 per km cycled, 2 per swim lap, plus quest and challenge rewards.
- Levels need 500, 1,500, 3,000, 5,000… XP in total (`250 × L × (L − 1)`).
- An active day is reaching your step goal or 30 active minutes in any sport. Streaks count consecutive active days.
- The daily challenge rotates every day: brisk intervals, a 3 km run, a 30 minute walk, a 10 km ride, 20 swim laps, 12,000 steps, or two sports in one day.

All data is stored on the phone with AsyncStorage. Stroll only reads from Health Connect; it never writes to it. Google / Apple sign-in and cloud sync are planned for a later version.

## Live together

The People tab shows friends live on the map during workouts, anonymous activity in busy areas, and group walks with a shared goal. It needs a Supabase project: see [docs/live-together.md](docs/live-together.md). The privacy rules (only during workouts, start and end of routes hidden, adults only, anonymous areas of 3 or more, friends only by invite) are enforced in the database (`supabase/migrations/`).

## Design tokens

All visual values live in `src/constants/theme.ts`; screens use these instead of literals:

| Token | What it holds |
| --- | --- |
| `C` | Colours: brand (purple, lime), inks, sport tints, backdrops (`grass`, `haze`, `pool`, `night`) |
| `G`, `frost` | Glass values: frosted fill and rim, bar tracks on light and dark glass. `...frost` styles a small frosted item |
| `GLASS_TONES` | The seven materials of `<Glass tone>`: light, sheet, purple, lime, sky, dark, darkSheet |
| `TYPE` | Text sizes by role: micro 11, label 12, body 14, heading 17, stat 22, title 28, hero 40, display 52 (`<T size="heading">`) |
| `R` | Corner radii: xs 4, sm 12, md 20, lg 28, sheet 36, pill 999 (also circles) |
| `S` | Spacing on a 2 pt grid: 2, 4, 8, 12, 16, 20, 24 |
| `shadow` | The purple shadow under floating glass |

Buttons (`BigButton`, `GlassButton`) take `disabled` and `loading`; when `onPress` returns a Promise they show the loading state until it settles and ignore presses meanwhile. `Toggle` takes `disabled`.

## Run it

```bash
npm install
npx expo start
```

- **iPhone**: Expo Go works for steps, GPS and reminders.
- **Android**: Expo Go includes neither the activity-recognition permission nor Health Connect, so use a development build (`npx eas-cli@latest build --profile development --platform android`), install it, then `npx expo start`.
- **Web**: `npx expo start --web` runs in demo mode.

## Build

```bash
npx eas-cli@latest build --profile preview --platform android   # installable APK
npx eas-cli@latest build --profile production --platform all    # store builds
```

Or locally, with the Android SDK installed:

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

The bundle id and Android package are `com.oussdsgn.stroll`. Before publishing on Google Play, declare the Health Connect (steps, heart rate) and background location access in the Play Console, and add a privacy policy.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

## Project layout

```
src/app/                 screens (Expo Router)
  (tabs)/                Home, Activity, Quests, Profile + the floating tab bar
  welcome.tsx  start.tsx  live.tsx  summary.tsx  challenge.tsx  workout.tsx  plan.tsx
src/components/          sport-scene (animated art), route-map, charts, ui, icons, confetti
src/lib/game.ts          sports, XP, levels, streaks, challenges, quests, badges (pure functions)
src/lib/store.tsx        state, persistence, live workout engine, step and GPS tracking
src/lib/gps.ts           background location task
src/lib/health*.ts       Health Connect (Android) and the stub for other platforms
src/lib/reminders.ts     workout reminders
```
