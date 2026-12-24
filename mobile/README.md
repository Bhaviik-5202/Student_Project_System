# SPS Academic — Mobile Application (`com.bhavik.sps`)

Native Android companion app for the **Student Project Management System (SPS)**, built with **React Native `0.88.2`**, **Expo SDK `58.1.5`**, **TypeScript `6.0.3`**, **React Navigation v7**, and **React Native Reanimated `4.7.1`**. Connects over HTTPS to the existing Express REST API and MongoDB database.

---

## Key Features

- **Native Authentication Flow**: Direct Login & Create Account screens (no introductory landing screen), compact no-scroll Create Account layout with **no back arrow**, enlarged `md` 3D orbiting logo, independent password visibility toggles, simultaneous multi-field validation, Next/Done keyboard chaining, 6-digit OTP verification, forgot/reset password, and Android hardware back exit dialog.
- **Custom `SPS3DLoader` (`src/components/animations/SPS3DLoader.tsx`)**: Reusable Reanimated 3D gyroscopic logo loader using `assets/icon.png`, three counter-rotating tilted rings, specular sheen sweep, grounding shadow, message label, and reduced-motion + Light/Dark theme support; wired globally via `CircularLogoLoader` and `LoadingState`.
- **Smart Android Keyboard Handling (`src/hooks/useKeyboard.ts`)**: Live `measureInWindow` overlap detection eliminates redundant blank/white gaps below inputs under Android `adjustResize` and edge-to-edge layouts across `ScreenContainer`, `KeyboardModalSheet`, `SelectPickerField`, `LoginScreen`, and `RegisterScreen`.
- **Dedicated Profile & Notifications Screens**: Full-screen Profile (with clean multi-line wrapping for long Department names and Roles/Designations, live current-password verification, password change, preferences, and Account Deletion request/cancel) and dedicated Notifications screen.
- **Dynamic Project Forms (`ProjectFormScreen.tsx`)**: Pulls all departments, categories, project types, semesters, academic years, and statuses dynamically from `GET /api/v1/projects/options` (`meta`), with full Edit mode support including `status`, `progress`, searchable student team selector (by enrollment number), and file uploads.
- **Full-Detail Student & Faculty Editing**: Dedicated `AddStudentScreen` and `AddFacultyScreen` (no header back arrows) handle both Creation (auto-generating unique Enrollment Number / Faculty ID) and Full-Detail Edit mode.
- **Calendar, Timelines & Meetings**: Exact 7-column aligned Month/Week/Day calendar with rounded blue square date selection; vertical Timeline + Milestones checklist; meeting details with `notes` & `outcomes`.
- **Encrypted Session & Network Resilience**: JWT stored via `expo-secure-store`, 45s cold-start timeout, offline banner via `@react-native-community/netinfo`, and friendly HTTP error normalization (`src/utils/errorHandler.ts`).

---

## Role-Based Access (`src/config/roles.ts` & `src/navigation/AppNavigator.tsx`)

Authoritative enforcement lives on the Express backend; the mobile app mirrors these exact permissions:

- **Admin (`admin`)**: Full dashboard, Admin Control Panel, User Management (no Add button), Staff List, Student List (Add/Edit/Delete), Projects CRUD & Guide/Team assignment, Project Types, Meetings CRUD, Timelines/Milestones, Resources, Analytics, Audit Logs, Backups, Batch Operations, and Deletion Request review.
- **Faculty (`faculty`)**: Faculty dashboard, **assigned projects only** (read-only + attach files & add reviews; no create/edit/progress/remove-file/delete), **all students read-only**, **meetings read-only** (no create/edit/delete), **no Staff List access**, and resource/timeline access.
- **Student (`student`)**: Student dashboard, assigned projects (read-only + reviews), meetings, timelines/milestones, resources, profile, help/legal, and account deletion requests.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| Framework | React Native `0.88.2` + Expo SDK `~58.1.5` + TypeScript `~6.0.3` |
| Navigation | React Navigation v7 (`native-stack`, `bottom-tabs`) |
| Animations | `react-native-reanimated` `4.7.1`, `react-native-gesture-handler`, `expo-linear-gradient` |
| HTTP & Storage | Axios (`1.x`), `expo-secure-store` (JWT/session), `@react-native-async-storage/async-storage` (theme) |
| Native Modules | `expo-file-system`, `expo-sharing`, `expo-document-picker`, `expo-notifications`, `expo-splash-screen`, `@react-native-community/netinfo` |
| Icons | `lucide-react-native` + `react-native-svg` |
| Testing | Jest + `jest-expo` + `@testing-library/react-native` |

---

## Folder Structure

```text
mobile/
├── assets/                   # Official logo (icon.png), adaptive icons, splash, app-icon-512.png
├── __tests__/                # Jest tests (apiConfig, errorHandler, roles, secureStorage)
├── src/
│   ├── components/           # AppHeader, AnimatedTabBar, DatePickerField, KeyboardModalBackdrop, RangeSlider, ScreenContainer, StatusPopup, TimePickerField, UI
│   │   └── animations/       # SPS3DLoader, CircularLogoLoader, AnimatedLogo, AnimatedInput, AnimatedButton, AnimatedSplashScreen, AnimatedScreenTransition, ExitConfirmModal
│   ├── config/               # env.ts, roles.ts, theme.ts
│   ├── context/              # AuthContext, DrawerContext, NetworkContext, NotificationContext, ThemeContext
│   ├── hooks/                # useKeyboard.ts
│   ├── navigation/           # AppNavigator.tsx (role-guarded stack + animated tabs)
│   ├── screens/
│   │   ├── admin/            # AdminControlPanelScreen, AdminScreens, BatchOperationsScreen
│   │   ├── auth/             # LoginScreen, RegisterScreen, VerifyOTPScreen, ForgotPasswordScreen, ResetPasswordScreen
│   │   ├── dashboard/        # DashboardScreen
│   │   ├── meetings/         # MeetingsListScreen, MeetingsCalendarScreen, MeetingDetailsScreen, MeetingFormScreen
│   │   ├── menu/             # AllMenusScreen
│   │   ├── notifications/    # NotificationsScreen
│   │   ├── people/           # PeopleScreens, AddStudentScreen, AddFacultyScreen
│   │   ├── profile/          # ProfileAndHelpScreens
│   │   ├── projects/         # ProjectsListScreen, ProjectDetailsScreen, ProjectFormScreen, ProjectGroupsScreen, GuideAllocationScreen, ProjectTypesScreen
│   │   ├── resources/        # ResourcesListScreen, ResourceDetailsScreen
│   │   ├── timeline/         # TimelinesScreen
│   │   └── web/              # WebAppScreen (legacy, unused)
│   ├── services/             # admin, api, auth, meeting, notification, people, project, resource, timeline
│   ├── types/                # index.ts
│   └── utils/                # errorHandler.ts, formatters.ts, secureStorage.ts
├── .env.example              # Optional local backend override template
├── app.config.ts             # Expo & Android API 36 config (CNG)
├── eas.json                  # EAS Build profiles
├── jest.config.js
├── PLAY_STORE_READINESS.md
└── package.json
```

*(Note: `android/` and `ios/` are excluded via `.gitignore` and generated via CNG / EAS Build or `npx expo prebuild`.)*

---

## Development, Testing & EAS Build

```bash
cd mobile
npm install

# Optional: copy .env.example to .env and set EXPO_PUBLIC_API_URL=http://<LAN_IP>:5000/api/v1 for local backend
cp .env.example .env

npx expo start            # Run in Expo Go
npm run typecheck         # TypeScript check (tsc --noEmit)
npm test -- --ci          # Jest unit tests
npx expo-doctor           # Check Expo SDK & dependency health
```

Production Android App Bundle (`.aab`) via EAS:
```bash
npx eas-cli login
npx eas-cli build --platform android --profile production
```

See [PLAY_STORE_READINESS.md](PLAY_STORE_READINESS.md) for Play Store listing metadata, icons, and Data Safety declarations.
