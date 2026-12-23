import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Dimensions,
  Linking,
  Platform,
  ScaledSize,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { WebView, WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';
import { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { RefreshCw, WifiOff, AlertTriangle } from 'lucide-react-native';
import { useNetwork } from '../../context/NetworkContext';
import { useTheme } from '../../context/ThemeContext';
import { API_ROOT_URL, APP_CONFIG, WEB_APP_URL } from '../../config/env';
import { CircularLogoLoader, ExitConfirmModal } from '../../components/animations';

interface WebAppScreenProps {
  /** Optional deep-linked URL to load initially */
  initialUrl?: string | null;
  /** Called once the initial page load finishes (or errors) so splash can dismiss */
  onInitialLoadDone?: () => void;
}

const WEB_ORIGIN = (() => {
  try {
    return new URL(WEB_APP_URL).origin;
  } catch {
    return 'https://student-project-system-beta.vercel.app';
  }
})();

const API_ORIGIN = (() => {
  try {
    return new URL(API_ROOT_URL).origin;
  } catch {
    return 'https://student-project-system-py2b.onrender.com';
  }
})();

function sanitizeFilename(name: string): string {
  const cleaned = String(name || 'download')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 96);
  return cleaned || `download_${Date.now()}`;
}

/**
 * Injected before web scripts execute:
 *  1) Syncs Light/Dark theme (`document.documentElement.classList.contains('dark')`)
 *     so the native StatusBar and safe areas match the web app automatically.
 *  2) Intercepts `blob:` / `data:` anchor downloads (used by CSV/XLSX/JSON/HTML exports
 *     and resource downloads in the web app) and forwards base64 to native `expo-file-system`
 *     + `expo-sharing`.
 *  3) Routes external `window.open(...)` links to React Native so they open in the system
 *     browser instead of getting swallowed by Android WebView.
 *  4) Reports SPA history state changes (`pushState` / `replaceState` / `popstate`) so the
 *     Android hardware Back button navigates cleanly inside React Router.
 */
const BRIDGE_SCRIPT = `
(function () {
  if (window.__SPS_RN_BRIDGE__) return;
  window.__SPS_RN_BRIDGE__ = true;

  var post = function (payload) {
    try {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
      }
    } catch (_) {}
  };

  // 0. Prevent duplicate top & bottom safe-area insets (native clearance is already applied)
  var applyInsetFix = function () {
    try {
      if (!document.getElementById('sps-rn-dedupe-insets')) {
        var style = document.createElement('style');
        style.id = 'sps-rn-dedupe-insets';
        style.textContent =
          '@media (max-width: 767px) {' +
          '  :root { --safe-area-top: 0px !important; --safe-area-bottom: 0px !important; --mobile-nav-height: 5rem !important; }' +
          '  header:not(.sps-page-header) { padding-top: 0px !important; }' +
          '  [data-mobile-nav="minimal"] #main-content { padding-top: 0.75rem !important; padding-bottom: 1.5rem !important; }' +
          '  [data-bottom-nav="visible"] #main-content { padding-bottom: 5rem !important; }' +
          '  #main-content:has(+ footer[class*="block"][class*="md:hidden"]) { padding-bottom: 1rem !important; }' +
          '  .sps-public-page { padding-top: 0.75rem !important; padding-bottom: 1.5rem !important; }' +
          '}';
        (document.head || document.documentElement).appendChild(style);
      }

      var nodes = document.querySelectorAll('[style*="safe-area-inset-"]');
      for (var i = 0; i < nodes.length; i++) {
        var raw = nodes[i].getAttribute('style') || '';
        if (
          raw.indexOf('safe-area-inset-top') !== -1 ||
          raw.indexOf('safe-area-inset-bottom') !== -1
        ) {
          var updated = raw
            .replace(/env\\(\\s*safe-area-inset-top[^)]*\\)/g, '0px')
            .replace(/env\\(\\s*safe-area-inset-bottom[^)]*\\)/g, '0px');
          if (updated !== raw) {
            nodes[i].setAttribute('style', updated);
          }
        }
      }
    } catch (_) {}
  };

  window.__SPS_APPLY_INSET_FIX__ = applyInsetFix;
  applyInsetFix();
  document.addEventListener('DOMContentLoaded', applyInsetFix);
  window.addEventListener('load', applyInsetFix);
  try {
    var obsTarget = document.documentElement;
    if (obsTarget) {
      new MutationObserver(function () {
        applyInsetFix();
      }).observe(obsTarget, { childList: true, subtree: true });
    }
  } catch (_) {}

  // Dev-only layout diagnostic (reported to Metro terminal)
  window.__SPS_REPORT_LAYOUT_DIAG__ = function () {
    try {
      var probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);width:0;pointer-events:none;visibility:hidden;';
      (document.body || document.documentElement).appendChild(probe);
      var probeStyle = window.getComputedStyle(probe);
      var envTop = probe.getBoundingClientRect().height;
      var envBottom = parseFloat(probeStyle.paddingBottom) || 0;
      probe.remove();

      var hdr = document.querySelector('header:not(.sps-page-header)');
      var main = document.getElementById('main-content');
      var pageHdr = document.querySelector('.sps-page-header');
      var footer = document.querySelector('footer[class*="block"][class*="md:hidden"]');
      var dock = document.querySelector('nav[aria-label="Mobile Navigation Dock"]');
      var hdrStyle = hdr ? window.getComputedStyle(hdr) : null;
      var mainStyle = main ? window.getComputedStyle(main) : null;
      var footerStyle = footer ? window.getComputedStyle(footer) : null;

      post({
        type: 'diag',
        url: window.location.pathname,
        envSafeAreaTop: envTop,
        envSafeAreaBottom: envBottom,
        visualViewportOffsetTop: window.visualViewport ? window.visualViewport.offsetTop : null,
        innerHeight: window.innerHeight,
        bodyPadTop: document.body ? window.getComputedStyle(document.body).paddingTop : null,
        headerTop: hdr ? hdr.getBoundingClientRect().top : null,
        headerHeight: hdr ? hdr.getBoundingClientRect().height : null,
        headerPadTop: hdrStyle ? hdrStyle.paddingTop : null,
        mainTop: main ? main.getBoundingClientRect().top : null,
        mainPadTop: mainStyle ? mainStyle.paddingTop : null,
        mainPadBottom: mainStyle ? mainStyle.paddingBottom : null,
        footerPadBottom: footerStyle ? footerStyle.paddingBottom : null,
        dockGapFromBottom: dock ? Math.round(window.innerHeight - dock.getBoundingClientRect().bottom) : null,
        pageHeaderTop: pageHdr ? pageHdr.getBoundingClientRect().top : null,
      });
    } catch (_) {}
  };

  // 1. Live Light / Dark theme sync
  var lastDark = null;
  var syncTheme = function () {
    var root = document.documentElement;
    if (!root) return;
    var isDark = root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark';
    if (isDark !== lastDark) {
      lastDark = isDark;
      post({ type: 'theme', isDark: isDark });
    }
  };
  try {
    syncTheme();
    document.addEventListener('DOMContentLoaded', syncTheme);
    new MutationObserver(syncTheme).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
  } catch (_) {}

  // 2. Intercept blob:/data: anchor downloads for native save/share sheet
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    try {
      var href = this.getAttribute('href') || this.href || '';
      var downloadName = this.getAttribute('download') || '';
      if (href && (href.indexOf('blob:') === 0 || href.indexOf('data:') === 0)) {
        var name = downloadName || 'sps_export';
        if (href.indexOf('data:') === 0) {
          post({ type: 'download', filename: name, dataUrl: href });
          return;
        }
        fetch(href)
          .then(function (r) { return r.blob(); })
          .then(function (blob) {
            var reader = new FileReader();
            reader.onloadend = function () {
              post({
                type: 'download',
                filename: name,
                dataUrl: reader.result,
                mimeType: blob.type || 'application/octet-stream',
              });
            };
            reader.readAsDataURL(blob);
          })
          .catch(function () {
            origClick.call(this);
          }.bind(this));
        return;
      }
    } catch (_) {}
    return origClick.apply(this, arguments);
  };

  // 3. Route external window.open() URLs to native browser / download handler
  var origOpen = window.open;
  window.open = function (url) {
    try {
      if (url && typeof url === 'string') {
        var abs = new URL(url, window.location.href).href;
        if (abs.indexOf('${API_ORIGIN}') === 0 && abs.indexOf('/download') !== -1) {
          post({ type: 'downloadUrl', url: abs });
          return null;
        }
        if (abs.indexOf('${WEB_ORIGIN}') !== 0 && /^https?:\\/\\//i.test(abs)) {
          post({ type: 'openExternal', url: abs });
          return null;
        }
      }
    } catch (_) {}
    return origOpen ? origOpen.apply(window, arguments) : null;
  };

  // 4. Report SPA route changes for reliable Android back handling
  var notifyRoute = function () {
    post({
      type: 'route',
      pathname: window.location.pathname,
      historyLength: window.history.length,
    });
  };
  var wrapHistory = function (fnName) {
    var orig = window.history[fnName];
    if (!orig) return;
    window.history[fnName] = function () {
      var res = orig.apply(this, arguments);
      setTimeout(notifyRoute, 0);
      return res;
    };
  };
  wrapHistory('pushState');
  wrapHistory('replaceState');
  window.addEventListener('popstate', notifyRoute);
  document.addEventListener('DOMContentLoaded', notifyRoute);
})();
true;
`;

const ROOT_PATHNAMES = new Set([
  '/',
  '/dashboard',
  '/login',
  '/register',
  '/admin/login',
  '/super-admin/login',
]);

/**
 * WebAppScreen
 * Wraps the existing deployed responsive Student Project Management System
 * (`WEB_APP_URL`) inside a native Expo WebView with:
 *  - Persistent localStorage/cookie auth sessions
 *  - Native Android back-button navigation + ExitConfirmModal at root
 *  - Native file download & share handling for blob:/data: exports & API downloads
 *  - Native file upload chooser via `<input type="file">`
 *  - Real-time Light/Dark theme synchronization with native StatusBar & safe areas
 *  - External link handoff, offline detection, and clean retry error screen
 */
export const WebAppScreen: React.FC<WebAppScreenProps> = ({
  initialUrl,
  onInitialLoadDone,
}) => {
  const { isConnected } = useNetwork();
  const { isDark: systemOrSavedDark } = useTheme();
  const insets = useSafeAreaInsets();
  const frame = useSafeAreaFrame();
  const webViewRef = useRef<WebView<object> | null>(null);
  const initialReportedRef = useRef(false);

  const [screenDims, setScreenDims] = useState(() => Dimensions.get('screen'));

  useEffect(() => {
    const sub = Dimensions.addEventListener(
      'change',
      ({ screen }: { screen: ScaledSize }) => {
        setScreenDims(screen);
      }
    );
    return () => sub.remove();
  }, []);

  // Only add safe-area insets that the native window has NOT already offset
  const windowInsetTop = Platform.OS === 'android' ? Math.max(0, frame.y) : 0;
  const windowInsetBottom =
    Platform.OS === 'android'
      ? Math.max(0, screenDims.height - (frame.y + frame.height))
      : 0;
  const windowInsetLeft = Platform.OS === 'android' ? Math.max(0, frame.x) : 0;
  const windowInsetRight =
    Platform.OS === 'android'
      ? Math.max(0, screenDims.width - (frame.x + frame.width))
      : 0;

  const nativeTopPadding = Math.max(0, Math.round(insets.top - windowInsetTop));
  const nativeBottomPadding = Math.max(
    0,
    Math.round(insets.bottom - windowInsetBottom)
  );
  const nativeLeftPadding = Math.max(
    0,
    Math.round(insets.left - windowInsetLeft)
  );
  const nativeRightPadding = Math.max(
    0,
    Math.round(insets.right - windowInsetRight)
  );

  const targetUrl = useMemo(() => {
    if (initialUrl && /^https?:\/\//i.test(initialUrl)) {
      if (initialUrl.startsWith(WEB_ORIGIN)) return initialUrl;
    }
    return WEB_APP_URL;
  }, [initialUrl]);

  const [webIsDark, setWebIsDark] = useState<boolean | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [currentPath, setCurrentPath] = useState('/');
  const [loadProgress, setLoadProgress] = useState(0);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const effectiveDark = webIsDark ?? systemOrSavedDark;
  const surfaceBg = effectiveDark ? '#020617' : '#f8fafc';
  const cardBg = effectiveDark ? '#0f172a' : '#ffffff';
  const borderCol = effectiveDark ? '#1e293b' : '#e2e8f0';
  const textCol = effectiveDark ? '#f8fafc' : '#0f172a';
  const mutedCol = effectiveDark ? '#94a3b8' : '#64748b';

  const finishInitialLoad = useCallback(() => {
    if (!initialReportedRef.current) {
      initialReportedRef.current = true;
      setIsInitialLoading(false);
      onInitialLoadDone?.();
    }
  }, [onInitialLoadDone]);

  // Safety timeout so splash never blocks forever on very slow connections
  useEffect(() => {
    const timer = setTimeout(finishInitialLoad, 7000);
    return () => clearTimeout(timer);
  }, [finishInitialLoad]);

  // Native file save/share helper for blob:/data: exports from the web app
  const saveAndShareDataUrl = useCallback(async (filename: string, dataUrl: string) => {
    try {
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        throw new Error('Invalid file payload.');
      }
      const base64 = dataUrl.slice(commaIdx + 1);
      const baseDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
      if (!baseDir) {
        throw new Error('Device storage directory is unavailable.');
      }
      const safeName = sanitizeFilename(filename);
      const targetUri = `${baseDir}${safeName}`;
      await FileSystem.writeAsStringAsync(targetUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(targetUri, {
          dialogTitle: `Open or Save ${safeName}`,
        });
      } else {
        Alert.alert('File Saved', `Saved ${safeName} to app cache.`);
      }
    } catch {
      Alert.alert('Download Failed', 'Unable to save this file right now.');
    }
  }, []);

  // Direct HTTP download link handler (e.g., /api/v1/resources/:id/download?token=...)
  const handleDirectDownloadUrl = useCallback(async (url: string) => {
    try {
      const baseDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
      if (!baseDir) {
        await Linking.openURL(url);
        return;
      }
      const urlObj = new URL(url);
      const guessedName = sanitizeFilename(
        urlObj.pathname.split('/').filter(Boolean).pop() || `sps_file_${Date.now()}`
      );
      const targetUri = `${baseDir}${guessedName}`;
      const downloaded = await FileSystem.downloadAsync(url, targetUri);
      if (downloaded.status >= 400) {
        await Linking.openURL(url);
        return;
      }
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(downloaded.uri, {
          dialogTitle: `Open or Save ${guessedName}`,
        });
      }
    } catch {
      Linking.openURL(url).catch(() => {
        Alert.alert('Download Failed', 'Unable to open this download link.');
      });
    }
  }, []);

  const handleWebMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data);
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'theme' && typeof msg.isDark === 'boolean') {
          setWebIsDark(msg.isDark);
        } else if (msg.type === 'diag' && __DEV__) {
          console.log('[LayoutInsetDiag]', {
            platform: Platform.OS,
            screenHeight: Math.round(screenDims.height),
            frameY: Math.round(frame.y),
            frameHeight: Math.round(frame.height),
            windowInsetBottom: Math.round(windowInsetBottom),
            insetsTop: Math.round(insets.top),
            insetsBottom: Math.round(insets.bottom),
            nativeTopPadding,
            nativeBottomPadding,
            ...msg,
          });
        } else if (msg.type === 'route' && typeof msg.pathname === 'string') {
          setCurrentPath(msg.pathname.replace(/\/+$/, '') || '/');
        } else if (msg.type === 'download' && msg.dataUrl) {
          void saveAndShareDataUrl(msg.filename || 'sps_export', msg.dataUrl);
        } else if (msg.type === 'downloadUrl' && msg.url) {
          void handleDirectDownloadUrl(msg.url);
        } else if (msg.type === 'openExternal' && msg.url) {
          void Linking.openURL(msg.url).catch(() => {});
        }
      } catch {
        // Ignore non-JSON messages posted by third-party scripts
      }
    },
    [
      frame.height,
      frame.y,
      handleDirectDownloadUrl,
      insets.bottom,
      insets.top,
      nativeBottomPadding,
      nativeTopPadding,
      saveAndShareDataUrl,
      screenDims.height,
      windowInsetBottom,
    ]
  );

  const handleNavigationStateChange = useCallback((navState: WebViewNavigation) => {
    setCanGoBack(navState.canGoBack);
    try {
      const parsed = new URL(navState.url);
      setCurrentPath(parsed.pathname.replace(/\/+$/, '') || '/');
    } catch {
      // ignore non-standard URLs
    }
  }, []);

  const handleShouldStartLoad = useCallback((request: ShouldStartLoadRequest) => {
    const url = request.url || '';
    if (!url) return false;

    // Always allow internal app origin and inline schemes
    if (
      url.startsWith(WEB_ORIGIN) ||
      url.startsWith('about:') ||
      url.startsWith('blob:') ||
      url.startsWith('data:')
    ) {
      return true;
    }

    // Intercept direct API file downloads
    if (url.startsWith(API_ORIGIN) && url.includes('/download')) {
      void handleDirectDownloadUrl(url);
      return false;
    }

    // Open external schemes (mailto:, tel:, external sites) in the system handler
    if (/^(mailto:|tel:|sms:|https?:\/\/)/i.test(url)) {
      void Linking.openURL(url).catch(() => {});
      return false;
    }

    return false;
  }, [handleDirectDownloadUrl]);

  // Android hardware Back button: go back in WebView history, or confirm exit at root
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showExitConfirm) {
        setShowExitConfirm(false);
        return true;
      }
      const isRootScreen = ROOT_PATHNAMES.has(currentPath);
      if (canGoBack && !isRootScreen && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      setShowExitConfirm(true);
      return true;
    });

    return () => subscription.remove();
  }, [canGoBack, currentPath, showExitConfirm]);

  const handleRetry = useCallback(() => {
    setLoadError(null);
    setLoadProgress(0);
    setReloadKey((k) => k + 1);
  }, []);

  // Fallback for `npm run web` preview
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.flex, { backgroundColor: surfaceBg }]}>
        <StatusBar style={effectiveDark ? 'light' : 'dark'} />
        <View
          style={{
            flex: 1,
            width: '100%',
            height: '100%',
          }}
        >
          <iframe
            src={targetUrl}
            title={APP_CONFIG.FULL_NAME}
            style={{ width: '100%', height: '100%', border: 'none' }}
          />
        </View>
      </View>
    );
  }

  const showOffline = !isConnected && !isInitialLoading && loadError !== null;

  return (
    <View
      style={[
        styles.flex,
        {
          backgroundColor: surfaceBg,
          paddingTop: nativeTopPadding,
          paddingBottom: nativeBottomPadding,
          paddingLeft: nativeLeftPadding,
          paddingRight: nativeRightPadding,
        },
      ]}
    >
      <StatusBar style={effectiveDark ? 'light' : 'dark'} />

      <View style={styles.flex}>
        {/* Thin overlay loading bar so WebView never shifts down vertically */}
        {loadProgress > 0 && loadProgress < 1 && !loadError && (
          <View
            pointerEvents="none"
            style={[
              styles.progressTrack,
              { backgroundColor: effectiveDark ? '#1e293b' : '#e2e8f0' },
            ]}
          >
            <View
              style={[
                styles.progressBar,
                { width: `${Math.round(loadProgress * 100)}%` },
              ]}
            />
          </View>
        )}

      {showOffline || loadError ? (
        <View style={[styles.errorWrap, { backgroundColor: surfaceBg }]}>
          <View
            style={[
              styles.errorCard,
              { backgroundColor: cardBg, borderColor: borderCol },
            ]}
          >
            <View
              style={[
                styles.errorIconBox,
                {
                  backgroundColor: showOffline
                    ? 'rgba(245,158,11,0.14)'
                    : 'rgba(239,68,68,0.14)',
                },
              ]}
            >
              {showOffline ? (
                <WifiOff size={26} color="#d97706" strokeWidth={1.75} />
              ) : (
                <AlertTriangle size={26} color="#dc2626" strokeWidth={1.75} />
              )}
            </View>

            <Text style={[styles.errorTitle, { color: textCol }]}>
              {showOffline ? 'No Internet Connection' : 'Unable to Load App'}
            </Text>
            <Text style={[styles.errorDesc, { color: mutedCol }]}>
              {showOffline
                ? 'Please check your Wi-Fi or mobile data and try again.'
                : loadError ||
                  'Could not reach the server right now. If the server was sleeping, please retry in a moment.'}
            </Text>

            <TouchableOpacity
              onPress={handleRetry}
              activeOpacity={0.85}
              style={styles.retryBtn}
            >
              <RefreshCw size={16} color="#ffffff" strokeWidth={2} />
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.flex}>
          <WebView<object>
            key={reloadKey}
            ref={webViewRef}
            source={{ uri: targetUrl }}
            originWhitelist={['https://*', 'http://*', 'about:*', 'blob:*', 'data:*']}
            style={[styles.flex, { backgroundColor: surfaceBg }]}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            cacheEnabled
            allowFileAccess
            allowFileAccessFromFileURLs={false}
            allowUniversalAccessFromFileURLs={false}
            setSupportMultipleWindows={false}
            allowsBackForwardNavigationGestures
            automaticallyAdjustContentInsets={false}
            contentInsetAdjustmentBehavior="never"
            overScrollMode="never"
            bounces={false}
            injectedJavaScriptBeforeContentLoaded={BRIDGE_SCRIPT}
            injectedJavaScript={`
              if (window.__SPS_APPLY_INSET_FIX__) window.__SPS_APPLY_INSET_FIX__();
              else { ${BRIDGE_SCRIPT} }
              true;
            `}
            onMessage={handleWebMessage}
            onNavigationStateChange={handleNavigationStateChange}
            onShouldStartLoadWithRequest={handleShouldStartLoad}
            onFileDownload={({ nativeEvent }) => {
              if (nativeEvent?.downloadUrl) {
                void handleDirectDownloadUrl(nativeEvent.downloadUrl);
              }
            }}
            onLoadProgress={({ nativeEvent }) => {
              setLoadProgress(nativeEvent.progress);
            }}
            onLoadEnd={() => {
              setLoadProgress(1);
              setLoadError(null);
              webViewRef.current?.injectJavaScript(`
                if (window.__SPS_APPLY_INSET_FIX__) window.__SPS_APPLY_INSET_FIX__();
                ${__DEV__ ? 'setTimeout(function(){ if (window.__SPS_REPORT_LAYOUT_DIAG__) window.__SPS_REPORT_LAYOUT_DIAG__(); }, 600);' : ''}
                true;
              `);
              finishInitialLoad();
            }}
            onError={({ nativeEvent }) => {
              if (nativeEvent.description) {
                setLoadError(nativeEvent.description);
              } else {
                setLoadError('A network error occurred while loading the application.');
              }
              finishInitialLoad();
            }}
            onHttpError={({ nativeEvent }) => {
              if (nativeEvent.statusCode >= 500 && nativeEvent.url.startsWith(WEB_ORIGIN)) {
                setLoadError(`Server returned error ${nativeEvent.statusCode}. Please try again.`);
                finishInitialLoad();
              }
            }}
            renderLoading={() => (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: surfaceBg }]}>
                <CircularLogoLoader message="Loading Student Project System…" />
              </View>
            )}
            startInLoadingState
          />
        </View>
      )}
      </View>

      {/* Native Exit Confirmation at Root Screen (Android Back Button) */}
      <ExitConfirmModal
        visible={showExitConfirm}
        onCancel={() => setShowExitConfirm(false)}
        onConfirm={() => {
          setShowExitConfirm(false);
          BackHandler.exitApp();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  progressTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    height: 2.5,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#4f46e5',
  },
  errorWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  errorIconBox: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  errorDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
  },
  retryBtn: {
    marginTop: 20,
    height: 46,
    minWidth: 150,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#4f46e5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  retryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
