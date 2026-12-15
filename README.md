# Stroll

Walking, gamified. Stroll turns daily steps into quests, streaks, XP levels and badges, with an animated walker who walks while you walk and sits down to rest when you stop.

Built with Expo SDK 58, Expo Router and React Native Reanimated.

## What's in the app

| Screen | What it does |
| --- | --- |
| Welcome | Asks your name and for step-counter access |
| Home | Today's steps, distance and calories over the park scene, daily goal, XP, **Start Walk** |
| Live walk | The animated walker, live step count, time, km, kcal and goal progress. Pause, or stand still for 10 seconds, and he sits on a rock to rest |
| Walk complete | Walk totals and the rewards earned: XP, quests, badges, streak, level-ups, with confetti |
| Activity | Step ring, calories / km / minutes, last 7 days |
| Quests | Level and XP, this week's streak, 3 daily quests (reset at midnight), a weekly 40 km challenge |
| Profile | Lifetime stats, 6 badges, settings (name, daily goal, stride length, body weight) |

### How steps are counted

- **Live walks** use the phone's step counter through `Pedometer.watchStepCount` from `expo-sensors` (Core Motion on iOS, the step sensor on Android).
- **Whole-day history**, so walking without the app open still counts towards goals, streaks and XP:
  - **iOS** reads the last 7 days from Core Motion with `Pedometer.getStepCountAsync`.
  - **Android** reads the last 7 days from **Health Connect** (`react-native-health-connect` 5.2, the last release for React Native 0.88). Stroll asks for read access to Steps during onboarding, and Profile › Step history shows the status with a Connect / Manage button. Health Connect only has steps if something records them: the phone itself on Android 14+ (on supported devices), Google Fit, Samsung Health or a watch app.
  - A day's total is whichever is higher: the phone's count or the steps from walks in Stroll, so nothing is counted twice.
- **Demo mode**: when no step counter is available (web, a simulator, or access refused), steps are simulated at a calm walking pace (about 100 a minute). The walk screen says so and offers a fast-forward button.

### Rules

- 1 XP for every 10 steps, plus 50 XP per daily quest and 200 XP for the weekly challenge.
- Levels need 500, 1,500, 3,000, 5,000… XP in total (`250 × L × (L − 1)`).
- A streak is consecutive days at or above your daily goal.
- Distance = steps × stride length. Calories ≈ 0.5 kcal per kg of body weight per 1,000 steps.

All data is stored on the phone with AsyncStorage. Stroll only reads from Health Connect; it never writes to it.

## Run it

```bash
npm install
npx expo start
```

- **iPhone**: scan the QR code with the camera to open it in Expo Go. The step counter works there.
- **Android**: Expo Go includes neither the activity-recognition permission nor Health Connect, so use a development build:

  ```bash
  npx eas-cli@latest build --profile development --platform android
  ```

  Install the build on the phone, then run `npx expo start` and open the project from it.
- **Web**: `npx expo start --web` runs in demo mode.

## Build for the stores

```bash
npx eas-cli@latest build --profile preview --platform android   # installable APK for testing
npx eas-cli@latest build --profile production --platform all    # store builds
npx eas-cli@latest submit --platform ios                        # App Store / TestFlight
```

The bundle id and Android package are `com.oussdsgn.stroll` (`app.json`).

Before publishing on Google Play, declare the Health Connect Steps read access in the Play Console (Google reviews it, which can take a week or more), and add a privacy policy screen: Health Connect opens the app with `androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE` when someone taps "privacy policy" in its permission dialog. Installing an APK directly (the `preview` profile) needs neither.

## Checks

```bash
npm run typecheck
npm run lint
npx expo-doctor
```

## Project layout

```
src/app/               screens (Expo Router)
  (tabs)/              Home, Quests, Activity, Profile + the floating tab bar
  welcome.tsx          onboarding
  walk.tsx             live walk
  done.tsx             walk complete
src/components/        walk-scene (the animated walker), confetti, icons, shared UI
src/lib/game.ts        XP, levels, quests, streaks, badges (pure functions)
src/lib/store.tsx      saved state, step counter and the walk session
src/lib/health*.ts     Health Connect step history (Android; no-op elsewhere)
src/constants/         colours and fonts
assets/images/stroll/  illustrations and the walker's animation layers
```

### The walker animation

The walker is one illustration cut into three layers (body, back leg, front leg). The legs swing from the hips and the body bobs in time with each step, while a seamless park strip scrolls behind him. When resting, the scene stops and a seated pose fades in with a breathing motion and floating "z"s. See `src/components/walk-scene.tsx`.

Illustrations were generated with Magnific.
