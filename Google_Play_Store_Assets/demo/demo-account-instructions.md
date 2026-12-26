# Demo Account & App Access Instructions — SPS Academic

**Application:** SPS Academic (`com.bhavik.sps`)  
**Backend API:** `https://student-project-system-py2b.onrender.com/api/v1`  
**Web Portal:** `https://student-project-system-beta.vercel.app`

> **Security Notice:** This document intentionally contains **no production credentials, passwords, API keys, or database secrets**. No production demo account has been created without explicit authorization.

---

## 1. User Roles & Access Matrix

Verified directly from `mobile/src/config/roles.ts` and backend role checks:

| Role | Account Creation | Core Accessible Features (Mobile App) | Key Restrictions |
| :--- | :--- | :--- | :--- |
| **Student** (`student`) | Self-registration in app / web with **email OTP verification** (or Admin-created). Auto-assigned unique Enrollment Number (`YY+DEPT+SEQ`). | Student Dashboard, assigned Projects (view + add review), Groups, Timelines/Milestones (view), Meetings & Calendar (view), Academic Resource Library (view/download/share), Notifications, Profile, Change Password, Theme, Permanent Account Deletion Request. | Assigned projects only; cannot upload project files; cannot edit locked fields (`department`, `semester`, `academicYear`, `enrollmentNumber`); cannot manage users, staff, students, meetings, or admin settings. |
| **Faculty Guide** (`faculty`) | **Admin-provisioned only** (public faculty self-signup disabled). Auto-assigned unique Faculty ID. | Faculty Dashboard, assigned Projects (view, attach files, add review), Timelines/Milestones (manage), Meetings & Calendar (view), Student Directory (**read-only**), Resource Library (view/download/share), Notifications, Profile, Change Password, Theme, Permanent Account Deletion Request. | Assigned projects only; **no Staff List**; cannot add/edit/delete students, faculty, projects, or meetings in the mobile app; no Admin Control Panel, Audit Logs, Backups, or System Settings. |
| **Administrator** (`admin`) | Provisioned via backend environment seed / Admin management. | Full access: Admin Dashboard, Admin Control Panel (incl. Account Deletion Review), Projects (create/edit/delete/archive, assign guide & students, project types, update progress), Meetings (schedule/edit/delete), Resources (upload/edit/delete), People & Access (Student List, Add/Edit Student, Staff List, Add/Edit Faculty, User Management), Analytics, Audit Logs, Backups, Batch Operations, System Settings. | Should **NOT** be shared with external reviewers for Play Store App Access. |

---

## 2. Login Procedure (Android App)

1. Launch **SPS Academic** (`com.bhavik.sps`). The app opens directly to the **Login** screen (no welcome/onboarding gate).
2. Enter a registered **Email Address** and **Password**.
3. Tap **Login** (HTTPS POST to `/api/v1/auth/login`).
4. On success, the signed JWT token and user profile are stored in encrypted on-device storage (`expo-secure-store`) and the user is routed to their role-specific Dashboard.
5. Pressing **Log Out** in Profile displays a **Log Out?** confirmation dialog, clears local credentials, and returns to Login. Pressing the Android hardware back button at the root screen shows **Exit App?** without clearing the session.

---

## 3. Safe Procedure for Providing a Google Play Reviewer Account

Because the app requires authentication to access dashboards and core features, Google Play reviewers require working login credentials in **Play Console → App content → App access**.

**Recommended safe approach (requires owner approval before executing):**

1. **Create a dedicated non-admin Student reviewer account** in the production system (using Student self-registration with a controlled email inbox, or via an Admin account).
   - **Do NOT provide Admin credentials.**
   - Use realistic, **non-personal sample data** (avoid real student emails, phone numbers, or grades).
2. **Assign sample academic records** so reviewers see a populated app (not an empty state):
   - Assign at least 1 sample project, 1 milestone/timeline entry, 1 upcoming or past meeting, and 1 shared sample resource document.
3. **Verify the login credentials** on the live Android app before entering them into Play Console.
4. **Do NOT commit the reviewer password to GitHub or store it in this file.** Enter the credentials only inside Play Console's encrypted **App Access** form (along with a short note: *"Student account — public student registration uses email OTP verification; Faculty and Admin accounts are institution-provisioned."*).
5. **Post-Review Hygiene:** Rotate the reviewer account's password or remove the temporary demo account once review is complete (or keep it isolated strictly to non-personal sample data for future app updates).

---

## 4. Suggested Play Console "App Access" Note (Template)

Copy and fill in **only inside Play Console** after creating the approved demo account:

```text
Role: Student (non-admin)
Email: <YOUR_DEDICATED_STUDENT_DEMO_EMAIL>
Password: <YOUR_DEDICATED_STUDENT_DEMO_PASSWORD>

Notes:
- SPS Academic opens directly to Login.
- Enter the Student email and password above and tap "Login".
- The account is pre-assigned sample project, meeting, timeline, and resource data (no personal data).
- Student self-registration requires email OTP verification; Faculty and Admin accounts are institution-provisioned and intentionally excluded from this demo account.
- Account deletion can be viewed under Profile → Delete Account (please do not delete this shared review account) or on the public web page: https://student-project-system-beta.vercel.app/delete-account
```
