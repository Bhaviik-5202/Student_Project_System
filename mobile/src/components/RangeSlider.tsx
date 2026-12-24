import React, { useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';

const QUICK_STEPS = [0, 25, 50, 75, 100];

interface RangeSliderProps {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

export const RangeSlider: React.FC<RangeSliderProps> = ({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
}) => {
  const { colors } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const trackWidthRef = useRef(0);
  const startValRef = useRef(value);
  const valueRef = useRef(value);
  valueRef.current = value;

  const clamped = Math.min(max, Math.max(min, Math.round(value)));
  const ratio = max > min ? (clamped - min) / (max - min) : 0;

  const clampStep = (raw: number) => {
    const snapped = Math.round(raw / step) * step;
    return Math.min(max, Math.max(min, snapped));
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const w = trackWidthRef.current;
          if (w > 0) {
            const x = Math.min(w, Math.max(0, evt.nativeEvent.locationX));
            const next = clampStep(min + (x / w) * (max - min));
            startValRef.current = next;
            onChange(next);
          } else {
            startValRef.current = valueRef.current;
          }
        },
        onPanResponderMove: (_evt, gesture) => {
          const w = trackWidthRef.current;
          if (w <= 0) return;
          const deltaVal = (gesture.dx / w) * (max - min);
          onChange(clampStep(startValRef.current + deltaVal));
        },
      }),
    [min, max, step, onChange]
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    trackWidthRef.current = w;
    setTrackWidth(w);
  };

  const accentColor =
    clamped === 100 ? colors.success : clamped >= 50 ? colors.primary : colors.warning;

  return (
    <View style={styles.container}>
      <View style={styles.valueRow}>
        <TouchableOpacity
          onPress={() => onChange(clampStep(clamped - 5))}
          style={[styles.stepBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          accessibilityLabel="Decrease progress by 5 percent"
        >
          <Minus size={16} color={colors.text} />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={[styles.pctText, { color: accentColor }]}>{clamped}%</Text>
          <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
            {clamped === 100
              ? 'Ready to mark Completed'
              : clamped === 0
                ? 'Not started yet'
                : 'Drag slider or tap presets'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => onChange(clampStep(clamped + 5))}
          style={[styles.stepBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          accessibilityLabel="Increase progress by 5 percent"
        >
          <Plus size={16} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.touchArea} onLayout={handleLayout} {...panResponder.panHandlers}>
        <View style={[styles.track, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.fill,
              { width: `${ratio * 100}%`, backgroundColor: accentColor },
            ]}
          />
        </View>
        {trackWidth > 0 && (
          <View
            pointerEvents="none"
            style={[
              styles.thumb,
              {
                left: Math.min(trackWidth - 26, Math.max(0, ratio * trackWidth - 13)),
                backgroundColor: '#ffffff',
                borderColor: accentColor,
              },
            ]}
          />
        )}
      </View>

      <View style={styles.presetRow}>
        {QUICK_STEPS.map((pct) => {
          const active = clamped === pct;
          return (
            <TouchableOpacity
              key={pct}
              onPress={() => onChange(pct)}
              style={[
                styles.presetChip,
                {
                  backgroundColor: active ? accentColor : colors.surface,
                  borderColor: active ? accentColor : colors.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: active ? '#ffffff' : colors.textSecondary,
                }}
              >
                {pct}%
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 10, marginBottom: 14 },
  valueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctText: { fontSize: 30, fontWeight: '900', lineHeight: 34 },
  touchArea: { height: 36, justifyContent: 'center', position: 'relative' },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  thumb: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 3.5,
    shadowColor: '#0f172a',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  presetRow: { flexDirection: 'row', gap: 6 },
  presetChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
});
