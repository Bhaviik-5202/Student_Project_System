import React, { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme, LinkingOptions } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Linking from 'expo-linking';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { NetworkProvider } from './src/context/NetworkContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { NotificationProvider } from './src/context/NotificationContext';
import { AppNavigator } from './src/navigation/AppNavigator';

SplashScreen.preventAutoHideAsync().catch(() => {});

const linking: LinkingOptions<any> = {
  prefixes: [
    Linking.createURL('/'),
    'spsacademic://',
    'https://student-project-system-beta.vercel.app',
  ],
  config: {
    screens: {
      Login: 'login',
      Register: 'register',
      VerifyOTP: 'verify-otp',
      ForgotPassword: 'forgot-password',
      ResetPassword: 'reset-password/:token?',
      MainTabs: {
        screens: {
          HomeTab: 'dashboard',
          ProjectsTab: 'projects',
          MeetingsTab: 'meetings',
          ResourcesTab: 'resources',
          ProfileTab: 'profile',
        },
      },
      ProjectDetails: 'projects/:id',
      Notifications: 'notifications',
    },
  },
};

const RootShell: React.FC = () => {
  const { isDark, colors } = useTheme();
  const { isInitializing } = useAuth();

  useEffect(() => {
    if (!isInitializing) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isInitializing]);

  const navTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          primary: colors.primary,
          background: colors.background,
          card: colors.card,
          text: colors.text,
          border: colors.border,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          primary: colors.primary,
          background: colors.background,
          card: colors.card,
          text: colors.text,
          border: colors.border,
        },
      };

  const content = (
    <>
      <StatusBar style={colors.statusBarStyle} />
      <NavigationContainer theme={navTheme} linking={linking}>
        <AppNavigator />
      </NavigationContainer>
    </>
  );

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          webStyles.backdrop,
          { backgroundColor: isDark ? '#020617' : '#e2e8f0' },
        ]}
      >
        <View
          style={[
            webStyles.phoneFrame,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        >
          {content}
        </View>
      </View>
    );
  }

  return content;
};

const webStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  phoneFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 430,
    maxHeight: 880,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#0f172a',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
  },
});

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <NetworkProvider>
          <AuthProvider>
            <NotificationProvider>
              <RootShell />
            </NotificationProvider>
          </AuthProvider>
        </NetworkProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
