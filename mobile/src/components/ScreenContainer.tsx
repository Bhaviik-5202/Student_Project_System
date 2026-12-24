import React from 'react';
import {
  Dimensions,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WifiOff } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useNetwork } from '../context/NetworkContext';
import { useAutoScrollToFocusedInput } from '../hooks/useKeyboard';

/**
 * Computes only the safe-area insets that the Android window has NOT already
 * offset (prevents duplicate top/bottom empty strips in Expo Go & edge-to-edge).
 */
export function useSmartSafeInsets() {
  const insets = useSafeAreaInsets();
  const frame = useSafeAreaFrame();
  const screen = Dimensions.get('screen');

  if (Platform.OS !== 'android') {
    return insets;
  }

  const windowTop = Math.max(0, frame.y);
  const windowBottom = Math.max(0, screen.height - (frame.y + frame.height));
  const windowLeft = Math.max(0, frame.x);
  const windowRight = Math.max(0, screen.width - (frame.x + frame.width));

  return {
    top: Math.max(0, Math.round(insets.top - windowTop)),
    bottom: Math.max(0, Math.round(insets.bottom - windowBottom)),
    left: Math.max(0, Math.round(insets.left - windowLeft)),
    right: Math.max(0, Math.round(insets.right - windowRight)),
  };
}

interface ScreenContainerProps {
  children: React.ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  edges?: Array<'top' | 'bottom' | 'left' | 'right'>;
}

export const OfflineBanner: React.FC = () => {
  const { isConnected, isInternetReachable } = useNetwork();
  const { colors } = useTheme();

  if (isConnected && isInternetReachable) return null;

  return (
    <View style={[styles.offlineBanner, { backgroundColor: colors.error }]}>
      <WifiOff size={15} color="#ffffff" />
      <Text style={styles.offlineText}>
        No internet connection. Showing cached view.
      </Text>
    </View>
  );
};

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  style,
  contentStyle,
  edges = ['top', 'left', 'right'],
}) => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const { scrollViewRef, onScroll, keyboard } = useAutoScrollToFocusedInput();

  const paddingStyle: ViewStyle = {
    paddingTop: edges.includes('top') ? safe.top : 0,
    paddingBottom: edges.includes('bottom') ? safe.bottom : 0,
    paddingLeft: edges.includes('left') ? safe.left : 0,
    paddingRight: edges.includes('right') ? safe.right : 0,
  };

  // Dynamic bottom padding ONLY when the OS window actually leaves the keyboard overlapping
  const baseBottom =
    typeof contentStyle?.paddingBottom === 'number' ? contentStyle.paddingBottom : 28;
  const dynamicPaddingBottom =
    scroll && keyboard.isKeyboardVisible
      ? keyboard.effectiveInset > 0
        ? baseBottom + keyboard.effectiveInset + 12
        : Math.min(baseBottom, 18)
      : baseBottom;

  return (
    <View
      ref={keyboard.containerRef}
      onLayout={keyboard.onContainerLayout}
      collapsable={false}
      style={[
        styles.safe,
        { backgroundColor: colors.background },
        paddingStyle,
        style,
      ]}
    >
      <OfflineBanner />
      {scroll ? (
        <ScrollView
          ref={scrollViewRef}
          style={[styles.flex, { backgroundColor: colors.background }]}
          contentContainerStyle={[
            styles.scrollContent,
            contentStyle,
            { paddingBottom: dynamicPaddingBottom },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
                progressBackgroundColor={colors.card}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, contentStyle]}>{children}</View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 28,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  offlineText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
