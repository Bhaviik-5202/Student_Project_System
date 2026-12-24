# Google Play Store Readiness Checklist — SPS Academic

## 1. Store Listing Metadata

- **App Name**: `SPS Academic`
- **Package / Application ID**: `com.bhavik.sps`
- **Default Language**: English (United States)
- **App Category**: Education
- **Target API Level**: Android 16 (API Level `36`) / Min SDK `24` (Android 7.0+)
- **Version Name**: `1.0.0` (`versionCode: 1`)

### Short Description (Max 80 characters)
`Manage academic student projects, milestones, guides, and reviews on the go.` (77 chars)

### Full Description
`SPS Academic is the official companion mobile application for the Student Project Management System. Designed for universities, colleges, and academic departments, it connects students, faculty guides, and administrators in a unified workspace.

Key Features:
• Role-Specific Dashboards: Tailored experiences for Students, Faculty Guides, and Administrators.
• Project Tracking: View project proposals, team members, assigned guides, progress percentages, and evaluation reviews.
• Milestones & Timelines: Track project deliverables, due dates, and completion status.
• Meetings & Consultations: View upcoming review schedules, locations, and confirm attendance.
• Academic Resource Library: Browse and download project templates, guidelines, and reference documents directly on Android.
• Real-Time Alerts: Stay informed with unread notification tracking and in-app action alerts.
• Security First: Encrypted on-device credential storage via Android Keystore and HTTPS-only API communication.`

### Release Notes (`v1.0.0`)
- Initial production release of SPS Academic for Android.
- Full support for Student, Faculty, and Admin workflows backed by the Student Project System REST API.
- Added secure credential storage, dark/light theme support, offline status detection, and native document downloads.

---

## 2. Visual Assets Checklist

| Asset | Required Size | Status / Location |
| :--- | :--- | :--- |
| App Icon (Play Console) | `512 x 512` PNG (32-bit) | **Ready**: `mobile/assets/app-icon-512.png` (`512x512` ARGB PNG generated from brand emblem; `1024x1024` source preserved in `mobile/assets/icon.png`) |
| Android Adaptive Icon | Foreground + `#0E1A32` BG + Monochrome | Ready in `mobile/assets/android-icon-*.png` |
| Splash Screen | Centered brand cap on `#0E1A32` | Ready in `mobile/assets/splash-icon.png` |
| Feature Graphic | `1024 x 500` PNG/JPG | **Required before submission**: Create banner using `#0E1A32` navy background + `SPS Academic` title + logo |
| Phone Screenshots | Min 2 screenshots (`16:9` or `9:16`) | **Required before submission**: Capture from Android emulator/device (Login, Dashboard, Project Details, Resources, Profile) |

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

*Legacy broad storage permissions (`READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`) and unused hardware permissions (`RECORD_AUDIO`) are explicitly blocked in `app.config.ts`.*

### Target Audience & Content Rating
- **Target Audience**: Ages 16+ / College & University Students, Faculty, and Academic Administrators (not directed at children under 13).
- **Content Rating**: Everyone / Educational Utility (no violence, no UGC public social feed, no in-app purchases, no ads).

### App Access (For Google Play Reviewers)
Because the app requires authentication, provide Google Play reviewers with:
1. A non-admin **Student demo account** (email + password) created for Play review, OR instructions to register a test Student account with OTP verification.
2. Note in Play Console **App Access** instructions that Admin and Faculty accounts are institution-provisioned.
