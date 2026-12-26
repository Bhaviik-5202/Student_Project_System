# Google Play Store Readiness Checklist — SPS Academic

## 1. Store Listing Metadata

- **App Name**: `SPS Academic`
- **Package / Application ID**: `com.bhavik.sps`
- **Default Language**: English (United States)
- **App Category**: Education
- **Target API Level**: Android 16 (API Level `36`) / Min SDK `24` (Android 7.0+)
- **Version Name**: `1.0.0` (`versionCode: 1`)

### Short Description (Max 80 characters)
`Track student projects, faculty guides, milestones, meetings, and resources.` (76 chars)

### Full Description
See complete verified store listing text in [`../Google_Play_Store_Assets/store-listing/full-description.txt`](../Google_Play_Store_Assets/store-listing/full-description.txt) (canonical copy).

### Release Notes (`v1.0.0`)
See [`../Google_Play_Store_Assets/store-listing/release-notes.txt`](../Google_Play_Store_Assets/store-listing/release-notes.txt).

---

## 2. Visual Assets Checklist

| Asset | Required Size | Status / Location |
| :--- | :--- | :--- |
| App Icon (Play Console) | `512 x 512` PNG (32-bit) | **Ready**: `Google_Play_Store_Assets/app-icon-512x512.png` (verbatim copy of `mobile/assets/app-icon-512.png`, white `#FFFFFF` BG + official SPS emblem) |
| Android Adaptive Icon | Foreground + `#FFFFFF` BG + Monochrome | Ready in `mobile/assets/android-icon-*.png` (`backgroundColor: '#FFFFFF'` in `app.config.ts`) |
| Splash Screen | Centered logo on `#FFFFFF` | Configured in `app.config.ts` (`mobile/assets/splash-icon.png`); custom JS splash overlay removed |
| 3D Loader Icon | Dedicated circuit-cap PNG | Ready in `mobile/assets/3Dicon.png` (used by `SPS3DLoader.tsx`) |
| Feature Graphic | `1024 x 500` PNG | **Ready**: `Google_Play_Store_Assets/feature-graphic-1024x500.png` (`1024x500` ARGB PNG) |
| Phone Screenshots | Min 2 screenshots (`16:9` or `9:16`) | **Blocked in CI/local shell (no `adb`/emulator)**: Capture 6 genuine Android screenshots into `Google_Play_Store_Assets/screenshots/` (`login.png`, `dashboard.png`, `projects.png`, `meetings.png`, `resources.png`, `all-menus.png`) |

---

## 3. Policy, Legal & Safety Declarations

- **Privacy Policy URL**: `https://student-project-system-beta.vercel.app/privacy`
- **Account Deletion Web URL**: `https://student-project-system-beta.vercel.app/delete-account`
- **Terms & Conditions URL**: `https://student-project-system-beta.vercel.app/terms`
- **Support Email**: `er.bhavik5202@gmail.com`

### Google Play Data Safety Summary
- **Does your app collect or share user data?** Yes — collects Account Info (Name, Institutional Email, Phone optional), Academic Profile (Department, Semester, Academic Year, **Enrollment Number / Faculty ID**), and User-Submitted Content (Project descriptions, links, uploaded documents).
- **Is data encrypted in transit?** Yes (HTTPS/TLS enforced; cleartext HTTP disabled in release builds).
- **Can users request data deletion?** Yes — both in-app (**Profile → Delete Account**, requiring live password verification, reason selection, and typing `DELETE`) and on the web without installing the app (`https://student-project-system-beta.vercel.app/delete-account`, verified via password or 6-digit email OTP). Requests notify Administrators in real time, can be cancelled while pending, and are **automatically and permanently deleted after 7 days** if not confirmed earlier. Active login sessions are immediately invalidated upon deletion.
- **Data retention exceptions?** Collaborative team projects, active shared academic resources, and institutional reports are retained with the deleted user's identity unlinked/anonymized. Anonymized security audit log entries (plaintext email replaced by a non-reversible SHA-256 reference) are retained for security and compliance.
- **Is data shared with third parties or used for ads?** No.

### Permissions Justification
| Permission | Purpose |
| :--- | :--- |
| `INTERNET` | Required to communicate with the production REST API over HTTPS. |
| `ACCESS_NETWORK_STATE` | Used to detect offline state and display helpful connectivity feedback. |
| `POST_NOTIFICATIONS` | Used on Android 13+ to display local academic alert notifications when enabled by the user. |

*Legacy broad storage permissions (`READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`), unused hardware permissions (`RECORD_AUDIO`, `CAMERA`), and overlay permissions (`SYSTEM_ALERT_WINDOW`) are explicitly blocked in `app.config.ts`, and unused `expo-image-picker` has been uninstalled from `mobile/package.json`. Rebuild the production `.aab` (`versionCode: 2`) to apply these source changes and the `./assets/android-icon-monochrome.png` notification small icon to the Play bundle (full audit in `Google_Play_Store_Assets/compliance/play-store-compliance-report.md`).*

### Target Audience & Content Rating
- **Target Audience**: Ages 16+ / College & University Students, Faculty, and Academic Administrators (not directed at children under 13).
- **Content Rating**: Everyone / Educational Utility (no violence, no UGC public social feed, no in-app purchases, no ads).

### App Access (For Google Play Reviewers)
Because the app requires authentication, provide Google Play reviewers with:
1. A non-admin **Student demo account** (email + password) created for Play review, OR instructions to register a test Student account with OTP verification.
2. Note in Play Console **App Access** instructions that Admin and Faculty accounts are institution-provisioned.
