import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { NetworkProvider } from './src/context/NetworkContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import {
  NotificationProvider,
  setNotificationOpenHandler,
} from './src/context/NotificationContext';
import { NotificationToastHost } from './src/components/NotificationToast';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AnimatedSplashScreen, ExitConfirmModal } from './src/components/animations';

SplashScreen.preventAutoHideAsync().catch(() => {});

interface AndroidExitHandlerProps {
  navigationRef: ReturnType<typeof useNavigationContainerRef<any>>;
  splashVisible: boolean;
}

/**
 * AndroidExitHandler
 * Mounted strictly after NavigationContainer so its BackHandler listener runs
 * ahead of React Navigation's default exit handler:
 * - Pops back normally when `canGoBack()` is true (without breaking screen/tab navigation).
 * - Shows a single "Exit App?" confirmation popup on root screens (both signed-in and Login).
 * - Calls BackHandler.exitApp() ONLY after user confirms "Yes, Exit", preserving auth session.
 */
const AndroidExitHandler: React.FC<AndroidExitHandlerProps> = ({
  navigationRef,
  splashVisible,
}) => {
  const [exitModalVisible, setExitModalVisible] = useState(false);
  const exitDialogOpenRef = useRef(false);
  const splashVisibleRef = useRef(splashVisible);

  useEffect(() => {
    splashVisibleRef.current = splashVisible;
  }, [splashVisible]);

  const handleCancelExit = useCallback(() => {
    exitDialogOpenRef.current = false;
    setExitModalVisible(false);
  }, []);

  const handleConfirmExit = useCallback(() => {
    exitDialogOpenRef.current = false;
    setExitModalVisible(false);
    BackHandler.exitApp();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (splashVisibleRef.current || exitDialogOpenRef.current) {
        return true;
      }

      if (navigationRef.isReady() && navigationRef.canGoBack()) {
        navigationRef.goBack();
        return true;
      }

      exitDialogOpenRef.current = true;
      setExitModalVisible(true);
      return true;
    });

    return () => {
      subscription.remove();
      exitDialogOpenRef.current = false;
    };
  }, [navigationRef]);

  return (
    <ExitConfirmModal
      visible={exitModalVisible}
      onCancel={handleCancelExit}
      onConfirm={handleConfirmExit}
      variant="exit"
      title="Exit App?"
      description="Are you sure you want to exit the application?"
      cancelLabel="Cancel"
      confirmLabel="Yes, Exit"
    />
  );
};

const RootShell: React.FC = () => {
  const { isDark, colors } = useTheme();
  const { isInitializing, isAuthenticated } = useAuth();
  const navigationRef = useNavigationContainerRef<any>();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    setNotificationOpenHandler(() => {
      if (isAuthenticated && navigationRef.isReady()) {
        navigationRef.navigate('Notifications');
      }
    });
    return () => setNotificationOpenHandler(null);
  }, [isAuthenticated, navigationRef]);

  const handleSplashDone = useCallback(() => {
    setShowSplash(false);
  }, []);

  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: isDark,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.card,
        text: colors.text,
        border: colors.border,
        notification: colors.error,
      },
    };
  }, [colors, isDark]);

  const content = (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={colors.statusBarStyle} />
      <NavigationContainer ref={navigationRef} theme={navTheme}>
        <AppNavigator />
      </NavigationContainer>

      <AndroidExitHandler navigationRef={navigationRef} splashVisible={showSplash} />

      <NotificationToastHost />

      {showSplash && (
        <AnimatedSplashScreen ready={!isInitializing} onComplete={handleSplashDone} />
      )}
    </View>
  );

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          styles.webBackdrop,
          { backgroundColor: isDark ? '#020617' : '#e2e8f0' },
        ]}
      >
        <View
          style={[
            styles.phoneFrame,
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  webBackdrop: {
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
    <GestureHandlerRootView style={styles.root}>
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
    </GestureHandlerRootView>
  );
}
