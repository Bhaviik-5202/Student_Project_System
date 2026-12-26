# Google Play Data Safety Report — SPS Academic

**Package ID:** `com.bhavik.sps`  
**App Name:** SPS Academic  
**Version Audited:** `1.0.0` (`versionCode: 1`)  
**Audit Date:** December 26, 2026  
**Basis:** Direct source-code inspection of `backend/models/`, `backend/utils/cascadeCleanup.js`, `backend/utils/email.js`, `backend/services/accountDeletion.service.js`, `mobile/package.json`, `mobile/app.config.ts`, and `mobile/src/utils/secureStorage.ts`.

---

## 1. Summary Answers for Play Console

| Question | Answer | Evidence |
| :--- | :--- | :--- |
| Does the app collect or share required user data types? | **Yes (Collects)** | Account profiles, academic identifiers, projects, meetings, resources, and optional uploads are stored in MongoDB Atlas. |
| Does the app share user data with third parties (outside service providers)? | **No** | Zero ad networks, data brokers, or third-party analytics SDKs in `mobile/package.json` or `frontend/package.json`. Infrastructure providers (**MongoDB Atlas**, **Render**, **Vercel**, and configured email providers **Brevo** / **Resend** / **SMTP**) operate solely as service providers on the app's behalf. |
| Is all collected user data encrypted in transit? | **Yes** | Production API uses HTTPS (`https://student-project-system-py2b.onrender.com/api/v1`). `app.config.ts` enforces `usesCleartextTraffic: false`. |
| Do you provide a way for users to request data deletion? | **Yes** | Both in-app (**Profile → Delete Account**) and web (`https://student-project-system-beta.vercel.app/delete-account`), with real backend hard deletion and a 7-day automatic fallback. |
| Does the app contain ads? | **No** | No advertising SDKs present. |

---

## 2. Collected Data Types Breakdown

| Play Console Category | Data Type | Collected | Shared* | Optional / Required | Purpose | Stored Where |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Personal info** | Name | Yes | No | Required | App functionality, Account management | MongoDB Atlas + encrypted `expo-secure-store` cache |
| **Personal info** | Email address | Yes | No | Required | App functionality, Account management, OTP / notifications | MongoDB Atlas + encrypted `expo-secure-store` cache |
| **Personal info** | User IDs (`enrollmentNumber`, `facultyId`, DB `_id`) | Yes | No | Required (auto-generated) | App functionality, Account management | MongoDB Atlas + encrypted `expo-secure-store` cache |
| **Personal info** | Phone number | Yes | No | Optional | App functionality, Account management | MongoDB Atlas |
| **Personal info** | Other info (`bio`, `department`, `year`, `semester`, `academicYear`, `designation`, `qualification`, `specialization`, `grades`) | Yes | No | Mixed (dept/year/sem required for students) | App functionality | MongoDB Atlas |
| **Photos and videos** | Photos (profile avatar image) | Optional (web/API profile URL/upload only) | No | Optional | Account management (no camera/image-picker SDK in mobile app) | Configured backend storage / URL reference |
| **Files and docs** | Files and documents (project attachments, academic resources) | Yes | No | Optional | App functionality (user-selected via `expo-document-picker`) | Backend configured `/uploads` storage + MongoDB metadata |
| **App activity** | Other user-generated content (project proposals, reviews, milestones, meeting agendas, feedback/inquiries) | Yes | No | Optional / Feature-driven | App functionality | MongoDB Atlas |
| **App activity** | App interactions (activity feed & audit logs) | Yes | No | Required for security audit | App functionality, Security / fraud prevention | MongoDB Atlas |
| **Device or other IDs / Diagnostics** | IP address (security & deletion-request logs only) | Yes | No | Automatic on specific requests | Security, compliance, rate limiting | MongoDB Atlas (`DeletionRequest`, rate-limit memory) |

*\*Infrastructure service providers (**MongoDB Atlas**, **Render**, **Vercel**, **Brevo**/**Resend**/**Nodemailer SMTP**) process data strictly on the app's behalf under service-provider rules and do not constitute third-party advertising/data-broker sharing.*

---

## 3. Data Types NOT Collected

Verified absent from `mobile/package.json`, `backend/models/`, and `mobile/src/`:
- **Location** (approximate or precise)
- **Financial info** (payments, cards, bank accounts, purchase history)
- **Health and fitness**
- **Messages** (SMS/MMS, personal emails outside transactional auth OTP/notices)
- **Audio files** (`RECORD_AUDIO` explicitly blocked in `app.config.ts`)
- **Contacts / Calendar** (app uses its own internal meeting calendar, not device Calendar provider)
- **Web browsing history**
- **Advertising ID / cross-app tracking identifiers**

---

## 4. Security & Deletion Verification

- **Password Storage:** Salted `bcrypt` hash (`select: false` on Mongoose schema; never returned by API).
- **Session Storage (Android):** `expo-secure-store` with `keychainAccessible: WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
- **Theme Preference Storage (Android):** `AsyncStorage` stores only `sps_theme_mode` (`light` / `dark` / `system`).
- **Session Revocation:** `tokenVersion` incremented upon account deletion; checked in `backend/middleware/auth.middleware.js`.
- **Deletion Behavior (`backend/utils/cascadeCleanup.js`):**
  - Hard-deletes `User`, `Student`, `Staff`, `Notification`, `Activity`, `OTP`, draft `Resource`, solo `Meeting`, solo draft/proposed/rejected `Project`, and scrubs PII from completed `DeletionRequest`.
  - Anonymizes/unlinks shared collaborative `Project`, shared `Meeting`, active shared `Resource`, and institutional `Report`.
  - Redacts `AuditLog` email addresses with non-reversible SHA-256 prefix (`[redacted:...]`).
  - Automatic execution after **7 days** (`DELETION_GRACE_DAYS = 7`) via server startup check and 15-minute `setInterval`.

---

## 5. Additional Operational Notes

1. **Email OTP Service Providers:** Outbound verification emails transmit only the recipient email address and OTP/notice content to whichever provider is configured (`BREVO_API_KEY`, `RESEND_API_KEY`, or SMTP).
2. **Local `/uploads` Path on Render:** Upload filenames now use `crypto.randomUUID()`, `resource.url` is normalized to `/uploads/<filename>`, missing files return HTTP `404` instead of synthetic text, and downloads enforce path-containment checks. Long-term persistence across Render redeploys still requires a Render Persistent Disk or cloud object storage (S3/R2/Cloudinary).
3. **Android Merged Manifest Status:** Source configuration in `mobile/app.config.ts` now blocks `CAMERA` and `SYSTEM_ALERT_WINDOW`, removes unused `expo-image-picker`, and switches `expo-notifications` icon to `./assets/android-icon-monochrome.png`. Regenerating the `.aab` is required for these native changes to appear in the uploaded Play bundle.
