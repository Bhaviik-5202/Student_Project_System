import { ConfigContext, ExpoConfig } from 'expo/config';

type ExpoPlugin = NonNullable<ExpoConfig['plugins']>[number];

export default ({ config }: ConfigContext): ExpoConfig => {
  const plugins: ExpoPlugin[] = [
    'expo-secure-store',
    'expo-sharing',
    'expo-status-bar',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#FFFFFF',
        dark: {
          image: './assets/splash-icon.png',
          backgroundColor: '#071229',
        },
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/icon.png',
        color: '#2563eb',
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          compileSdkVersion: 37,
          targetSdkVersion: 36,
          minSdkVersion: 24,
          usesCleartextTraffic: false,
          enableProguardInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          extraProguardRules:
            '-keep class com.swmansion.reanimated.** { *; }\n-keep class com.facebook.react.turbomodule.** { *; }',
        },
      },
    ],
  ];

  return {
    ...config,
    name: 'SPS Academic',
    slug: 'sps-academic',
    owner: 'erbhaviiks-team',
    version: '1.0.0',
    orientation: 'portrait',
    scheme: 'spsacademic',
    userInterfaceStyle: 'automatic',
    icon: './assets/app-icon-512.png',
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.bhavik.sps',
    },
    android: {
      package: 'com.bhavik.sps',
      versionCode: 1,
      softwareKeyboardLayoutMode: 'resize',
      icon: './assets/app-icon-512.png',
      adaptiveIcon: {
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
        backgroundColor: '#FFFFFF',
      },
      permissions: [
        'android.permission.INTERNET',
        'android.permission.ACCESS_NETWORK_STATE',
        'android.permission.POST_NOTIFICATIONS',
      ],
      blockedPermissions: [
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
        'android.permission.RECORD_AUDIO',
      ],
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: [
            {
              scheme: 'https',
              host: 'student-project-system-beta.vercel.app',
              pathPrefix: '/reset-password',
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
      predictiveBackGestureEnabled: false,
    },
    web: {
      favicon: './assets/favicon.png',
      bundler: 'metro',
    },
    plugins,
    extra: {
      eas: {
        projectId: 'fb65e6ca-9f26-4c3b-b513-50b08d940154',
      },
      apiBaseUrl:
        process.env.EXPO_PUBLIC_API_URL ||
        'https://student-project-system-py2b.onrender.com/api/v1',
    },
  };
};
