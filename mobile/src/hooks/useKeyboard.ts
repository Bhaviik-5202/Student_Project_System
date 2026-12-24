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
} from 'react-native';

export interface KeyboardState {
  /** Raw soft keyboard height reported by the OS */
  keyboardHeight: number;
  /** Additional bottom inset needed ONLY when the OS window did not already resize */
  effectiveInset: number;
  /** Screen Y coordinate of the top edge of the keyboard (or window height when hidden) */
  keyboardTopY: number;
  isKeyboardVisible: boolean;
}

/**
 * Tracks soft keyboard geometry reliably across Android (Expo Go edge-to-edge AND adjustResize)
 * and iOS. Prevents double-padding when the OS already resizes the viewport.
 */
export function useKeyboardInset(): KeyboardState {
  const baselineHeightRef = useRef(Dimensions.get('window').height);
  const [state, setState] = useState<KeyboardState>({
    keyboardHeight: 0,
    effectiveInset: 0,
    keyboardTopY: Dimensions.get('window').height,
    isKeyboardVisible: false,
  });

  useEffect(() => {
    const dimSub = Dimensions.addEventListener('change', ({ window }: { window: ScaledSize }) => {
      // Only update baseline when keyboard is hidden (handles orientation changes)
      setState((prev) => {
        if (!prev.isKeyboardVisible) {
          baselineHeightRef.current = window.height;
        }
        return prev;
      });
    });

    const handleShow = (e: KeyboardEvent) => {
      const kbHeight = Math.max(0, Math.round(e.endCoordinates?.height || 0));
      const kbTopY = Math.round(
        e.endCoordinates?.screenY ||
          Math.max(0, Dimensions.get('screen').height - kbHeight)
      );
      const currentWinHeight = Dimensions.get('window').height;
      const alreadyResizedBy = Math.max(0, baselineHeightRef.current - currentWinHeight);

      let effectiveInset = kbHeight;
      if (Platform.OS === 'android') {
        // Subtract any resize the Android Activity already applied (prevents double-blank gaps)
        const remaining = kbHeight - alreadyResizedBy;
        effectiveInset = remaining > 24 ? Math.round(remaining) : 0;
      }

      setState({
        keyboardHeight: kbHeight,
        effectiveInset,
        keyboardTopY: kbTopY,
        isKeyboardVisible: kbHeight > 0,
      });
    };

    const handleHide = () => {
      baselineHeightRef.current = Dimensions.get('window').height;
      setState({
        keyboardHeight: 0,
        effectiveInset: 0,
        keyboardTopY: Dimensions.get('window').height,
        isKeyboardVisible: false,
      });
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
  }, []);

  return state;
}

/**
 * Helper hook for ScrollView containers: tracks scroll offset and automatically
 * scrolls the currently focused TextInput comfortably above the soft keyboard.
 */
export function useAutoScrollToFocusedInput() {
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollOffsetRef = useRef(0);
  const keyboard = useKeyboardInset();

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const scrollFocusedIntoView = useCallback(
    (overrideKeyboardTopY?: number, extraMargin = 28) => {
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
      scrollFocusedIntoView(keyboard.keyboardTopY, 32);
    }, 80);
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
