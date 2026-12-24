import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  KeyboardEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScaledSize,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

export interface KeyboardState {
  /** Raw soft keyboard height reported by the OS */
  keyboardHeight: number;
  /** Exact pixels of keyboard overlap not already handled by OS resize (0 when adjustResize shrunk the view) */
  effectiveInset: number;
  /** Screen Y coordinate of the top edge of the keyboard (or window height when hidden) */
  keyboardTopY: number;
  isKeyboardVisible: boolean;
}

/**
 * Tracks soft keyboard geometry accurately across Android (adjustResize AND edge-to-edge overlay)
 * and iOS. Measures the host container's live bottom edge (`measureInWindow`) so we NEVER
 * add duplicate padding or leave a blank band below input fields when Android already resized.
 */
export function useKeyboardInset() {
  const containerRef = useRef<React.ComponentRef<typeof View>>(null);
  const baselineHeightRef = useRef(Dimensions.get('window').height);
  const kbMetricsRef = useRef<{ height: number; topY: number; visible: boolean }>({
    height: 0,
    topY: Dimensions.get('window').height,
    visible: false,
  });

  const [state, setState] = useState<KeyboardState>({
    keyboardHeight: 0,
    effectiveInset: 0,
    keyboardTopY: Dimensions.get('window').height,
    isKeyboardVisible: false,
  });

  const computeAndCommit = useCallback((kbHeight: number, kbTopY: number) => {
    if (kbHeight <= 0) {
      setState({
        keyboardHeight: 0,
        effectiveInset: 0,
        keyboardTopY: Dimensions.get('window').height,
        isKeyboardVisible: false,
      });
      return;
    }

    const commitWithInset = (inset: number) => {
      setState({
        keyboardHeight: kbHeight,
        effectiveInset: inset > 12 ? Math.round(inset) : 0,
        keyboardTopY: kbTopY,
        isKeyboardVisible: true,
      });
    };

    if (Platform.OS === 'ios') {
      const node = containerRef.current;
      if (node && typeof node.measureInWindow === 'function') {
        node.measureInWindow((_x: number, y: number, _w: number, h: number) => {
          if (Number.isFinite(y) && Number.isFinite(h) && h > 0) {
            const bottomY = y + h;
            commitWithInset(Math.max(0, bottomY - kbTopY));
          } else {
            commitWithInset(kbHeight);
          }
        });
      } else {
        commitWithInset(kbHeight);
      }
      return;
    }

    // Android: measure the actual container bottom edge AFTER layout so adjustResize
    // (including Expo Go SDK 58 edge-to-edge WindowInsets resize) always resolves to 0!
    const node = containerRef.current;
    if (node && typeof node.measureInWindow === 'function') {
      node.measureInWindow((_x: number, y: number, _w: number, h: number) => {
        if (!Number.isFinite(y) || !Number.isFinite(h) || h <= 0) {
          const currentWinH = Dimensions.get('window').height;
          const resized = Math.max(0, baselineHeightRef.current - currentWinH);
          commitWithInset(Math.max(0, kbHeight - resized));
          return;
        }
        const containerBottomY = y + h;
        const overlap = Math.max(0, containerBottomY - kbTopY);
        commitWithInset(overlap);
      });
    } else {
      const currentWinH = Dimensions.get('window').height;
      const resized = Math.max(0, baselineHeightRef.current - currentWinH);
      commitWithInset(Math.max(0, kbHeight - resized));
    }
  }, []);

  const onContainerLayout = useCallback(() => {
    const m = kbMetricsRef.current;
    if (m.visible) {
      computeAndCommit(m.height, m.topY);
    } else {
      baselineHeightRef.current = Dimensions.get('window').height;
    }
  }, [computeAndCommit]);

  useEffect(() => {
    const dimSub = Dimensions.addEventListener('change', ({ window }: { window: ScaledSize }) => {
      const m = kbMetricsRef.current;
      if (!m.visible) {
        baselineHeightRef.current = window.height;
      } else {
        // Recompute when Android finishes resizing the window after keyboardDidShow
        requestAnimationFrame(() => computeAndCommit(m.height, m.topY));
      }
    });

    const handleShow = (e: KeyboardEvent) => {
      const kbHeight = Math.max(0, Math.round(e.endCoordinates?.height || 0));
      const kbTopY = Math.round(
        e.endCoordinates?.screenY ||
          Math.max(0, Dimensions.get('screen').height - kbHeight)
      );
      kbMetricsRef.current = { height: kbHeight, topY: kbTopY, visible: kbHeight > 0 };
      computeAndCommit(kbHeight, kbTopY);
      // Second measurement on next tick catches async Android adjustResize completion
      setTimeout(() => {
        if (kbMetricsRef.current.visible) {
          computeAndCommit(kbMetricsRef.current.height, kbMetricsRef.current.topY);
        }
      }, 60);
    };

    const handleHide = () => {
      kbMetricsRef.current = {
        height: 0,
        topY: Dimensions.get('window').height,
        visible: false,
      };
      baselineHeightRef.current = Dimensions.get('window').height;
      computeAndCommit(0, Dimensions.get('window').height);
    };

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, handleShow);
    const hideSub = Keyboard.addListener(hideEvent, handleHide);

    return () => {
      dimSub.remove();
      showSub.remove();
      hideSub.remove();
    };
  }, [computeAndCommit]);

  return {
    ...state,
    containerRef,
    onContainerLayout,
  };
}

/**
 * Helper hook for ScrollView containers: measures real container overlap against the
 * soft keyboard and automatically scrolls the focused TextInput comfortably into view.
 */
export function useAutoScrollToFocusedInput() {
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollOffsetRef = useRef(0);
  const keyboard = useKeyboardInset();

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const scrollFocusedIntoView = useCallback(
    (overrideKeyboardTopY?: number, extraMargin = 24) => {
      const sv = scrollViewRef.current;
      if (!sv) return;

      const kbTopY =
        overrideKeyboardTopY ??
        (keyboard.isKeyboardVisible
          ? keyboard.keyboardTopY
          : Dimensions.get('window').height);

      const focused = (TextInput.State as any)?.currentlyFocusedInput?.();
      if (!focused || typeof focused.measureInWindow !== 'function') return;

      focused.measureInWindow((_x: number, y: number, _w: number, h: number) => {
        if (!Number.isFinite(y) || !Number.isFinite(h)) return;
        const inputBottom = y + h;
        const visibleBottom = kbTopY - extraMargin;
        if (inputBottom > visibleBottom) {
          const delta = inputBottom - visibleBottom;
          sv.scrollTo({
            y: Math.max(0, scrollOffsetRef.current + delta),
            animated: true,
          });
        } else if (y < 72 && scrollOffsetRef.current > 0) {
          const pullUp = Math.min(scrollOffsetRef.current, 72 - y);
          sv.scrollTo({
            y: Math.max(0, scrollOffsetRef.current - pullUp),
            animated: true,
          });
        }
      });
    },
    [keyboard.isKeyboardVisible, keyboard.keyboardTopY]
  );

  useEffect(() => {
    if (!keyboard.isKeyboardVisible) return undefined;
    const timer = setTimeout(() => {
      scrollFocusedIntoView(keyboard.keyboardTopY, 24);
    }, 90);
    return () => clearTimeout(timer);
  }, [keyboard.isKeyboardVisible, keyboard.keyboardTopY, scrollFocusedIntoView]);

  return {
    scrollViewRef,
    scrollOffsetRef,
    onScroll,
    scrollFocusedIntoView,
    keyboard,
  };
}
