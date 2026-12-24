# SPS Academic — Mobile Agent Guidelines

This is an **Expo SDK 58 / React Native `0.88.2` / TypeScript `6.0.3`** mobile application (`com.bhavik.sps`). Prioritize mobile-first native patterns, Reanimated UI-thread performance, and strict parity with backend RBAC rules.

## Verify Installed Versions First

Expo ships breaking changes every SDK release. Before editing Expo, EAS, or React Native APIs:
1. Check `expo` and `react-native` versions in `mobile/package.json` (`~58.1.5` / `0.88.2`).
2. Consult the matching versioned docs at `https://docs.expo.dev/versions/v58.0.0/` or `https://docs.expo.dev/llms.txt`.

## Commands

```bash
npx expo install <package>  # Always use instead of npm install for Expo-compatible versions
npx expo start              # Start Metro dev server for Expo Go
npm run typecheck           # tsc --noEmit
npm test -- --ci            # Run Jest unit tests
npx expo-doctor             # Diagnose dependency & CNG config issues
npx expo install --fix      # Align native module versions
```

Run `npm run typecheck` and `npm test -- --ci` before declaring any mobile task done.

## Navigation & Architecture (Important)

- This project uses **React Navigation v7** (`@react-navigation/native-stack` + `@react-navigation/bottom-tabs`), **not** Expo Router.
- All route registrations and role guards live in [src/navigation/AppNavigator.tsx](src/navigation/AppNavigator.tsx); do not introduce `src/app/` routes unless migrating intentionally.
- Reuse shared primitives: `ScreenContainer`, `useKeyboardInset` (`src/hooks/useKeyboard.ts`), `SPS3DLoader` (`src/components/animations/SPS3DLoader.tsx`), `KeyboardModalSheet`, `AppHeader`, and `hasPermission()` (`src/config/roles.ts`).
- Do **not** commit `.env`, keystores, `.aab`/`.apk`, or generated `android/`/`ios/` directories — configure native behavior in `app.config.ts` and config plugins (CNG).

## Building with EAS

Use `npx eas-cli <command>` (`eas.json` defines `development`, `preview`, and `production` profiles). Do not trigger production builds or deploys unless explicitly requested.
