# Android Screenshots — Technical Limitation Notice

Genuine screenshots from the live React Native + Expo Android application (`com.bhavik.sps`) could not be captured automatically in this environment because neither **`adb`** (Android Debug Bridge) nor the **Android Emulator** (`emulator`) is installed, and no physical Android device is attached.

Per project policy, **no mockups, synthetic UI renders, or fake screenshots** were placed in this directory.

## Required Genuine Captures (16:9 or 9:16 PNG/JPG, 2–8 screenshots)

Capture these 6 screens from an Android device or emulator running `SPS Academic` (`com.bhavik.sps`) with non-personal demo data:

1. `login.png` — Login screen (showing SPS branding, email/password inputs, Create Account button)
2. `dashboard.png` — Role-specific Dashboard (Admin, Faculty, or Student view)
3. `projects.png` — Projects list / Project Details view
4. `meetings.png` — Meetings list or Calendar view
5. `resources.png` — Academic Resource Library
6. `all-menus.png` — All Menus navigation hub

## Recommended Capture Commands (Once `adb` / Device Is Available)

```bash
adb exec-out screencap -p > Google_Play_Store_Assets/screenshots/login.png
```
