import React, { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as Linking from 'expo-linking';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { NetworkProvider } from './src/context/NetworkContext';
import { AnimatedSplashScreen } from './src/components/animations';
import { WebAppScreen } from './src/screens/web/WebAppScreen';
import { WEB_APP_URL } from './src/config/env';

SplashScreen.preventAutoHideAsync().catch(() => {});

function resolveDeepLinkToWebUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  if (rawUrl.startsWith(WEB_APP_URL)) return rawUrl;

  if (rawUrl.startsWith('spsacademic://')) {
    const pathPart = rawUrl.replace(/^spsacademic:\/\/+/, '').replace(/^\/+/, '');
    if (pathPart) return `${WEB_APP_URL}/${pathPart}`;
  }
  return null;
}

const RootShell: React.FC = () => {
  const { isDark, colors } = useTheme();
  const [webReady, setWebReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [initialUrl, setInitialUrl] = useState<string | null>(null);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    Linking.getInitialURL()
      .then((url) => {
        const resolved = resolveDeepLinkToWebUrl(url);
        if (resolved) setInitialUrl(resolved);
      })
      .catch(() => {});
  }, []);

  const handleInitialLoadDone = useCallback(() => {
    setWebReady(true);
  }, []);

  const handleSplashDone = useCallback(() => {
    setShowSplash(false);
  }, []);

  const content = (
    <View style={styles.root}>
      <WebAppScreen
        initialUrl={initialUrl}
        onInitialLoadDone={handleInitialLoadDone}
      />
      {showSplash && (
        <AnimatedSplashScreen ready={webReady} onComplete={handleSplashDone} />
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
            <RootShell />
          </NetworkProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
