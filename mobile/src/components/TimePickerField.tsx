import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Clock, X } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useSmartSafeInsets } from './ScreenContainer';
import { parseISODate, toISODate } from './DatePickerField';

const HOURS_12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const QUICK_SLOTS = [
  '09:00 AM',
  '10:30 AM',
  '12:00 PM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM',
];

export interface ParsedTime {
  hour12: number;
  minute: number;
  period: 'AM' | 'PM';
}

export function formatTime12h(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

export function parseTime12h(value?: string | null): ParsedTime | null {
  if (!value) return null;
  const trimmed = value.trim().toUpperCase();
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (match12) {
    const h = Number(match12[1]);
    const m = Number(match12[2]);
    const p = match12[3] as 'AM' | 'PM';
    if (h >= 1 && h <= 12 && m >= 0 && m <= 59) {
      return { hour12: h, minute: m, period: p };
    }
  }
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h24 = Number(match24[1]);
    const m = Number(match24[2]);
    if (h24 >= 0 && h24 <= 23 && m >= 0 && m <= 59) {
      const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
      const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return { hour12, minute: m, period };
    }
  }
  return null;
}

export function to24Hour(t: ParsedTime): { hour: number; minute: number } {
  let hour = t.hour12 % 12;
  if (t.period === 'PM') hour += 12;
  return { hour, minute: t.minute };
}

export function combineDateAndTime(isoDate: string, timeStr: string): Date | null {
  const datePart = parseISODate(isoDate);
  const timePart = parseTime12h(timeStr);
  if (!datePart || !timePart) return null;
  const { hour, minute } = to24Hour(timePart);
  return new Date(
    datePart.getFullYear(),
    datePart.getMonth(),
    datePart.getDate(),
    hour,
    minute,
    0,
    0
  );
}

export function getNextAvailableSlot(): string {
  const now = new Date();
  const next = new Date(now.getTime());
  next.setSeconds(0, 0);
  const remainder = 30 - (next.getMinutes() % 30);
  next.setMinutes(next.getMinutes() + remainder);
  if (next.getTime() <= now.getTime() + 60000) {
    next.setMinutes(next.getMinutes() + 30);
  }
  const h24 = next.getHours();
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return formatTime12h(hour12, next.getMinutes(), period);
}

export function isTimeInPast(selectedDateIso: string, timeStr: string): boolean {
  const combined = combineDateAndTime(selectedDateIso, timeStr);
  if (!combined) return false;
  return combined.getTime() < Date.now() - 30000;
}

interface TimePickerFieldProps {
  label?: string;
  value: string;
  onChange: (time12h: string) => void;
  selectedDateIso?: string;
  placeholder?: string;
  required?: boolean;
  error?: string;
  disallowPast?: boolean;
}

export const TimePickerField: React.FC<TimePickerFieldProps> = ({
  label,
  value,
  onChange,
  selectedDateIso,
  placeholder = 'Select time',
  required,
  error,
  disallowPast = true,
}) => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const [open, setOpen] = useState(false);

  const isToday = useMemo(() => {
    if (!selectedDateIso) return false;
    return selectedDateIso === toISODate(new Date());
  }, [selectedDateIso]);

  const initialParsed = parseTime12h(value) || parseTime12h(getNextAvailableSlot()) || {
    hour12: 10,
    minute: 30,
    period: 'AM' as const,
  };

  const [hour12, setHour12] = useState<number>(initialParsed.hour12);
  const [minute, setMinute] = useState<number>(initialParsed.minute);
  const [period, setPeriod] = useState<'AM' | 'PM'>(initialParsed.period);

  const openPicker = () => {
    const base =
      parseTime12h(value) ||
      parseTime12h(getNextAvailableSlot()) || {
        hour12: 10,
        minute: 30,
        period: 'AM' as const,
      };
    setHour12(base.hour12);
    setMinute(base.minute - (base.minute % 5));
    setPeriod(base.period);
    setOpen(true);
  };

  const candidateTime = formatTime12h(hour12, minute, period);
  const candidatePast =
    Boolean(disallowPast && isToday && selectedDateIso) &&
    isTimeInPast(selectedDateIso!, candidateTime);

  const handleConfirm = () => {
    if (candidatePast) return;
    onChange(candidateTime);
    setOpen(false);
  };

  return (
    <View style={styles.group}>
      {label ? (
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          {label}
          {required ? <Text style={{ color: colors.error }}> *</Text> : null}
        </Text>
      ) : null}

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={openPicker}
        style={[
          styles.trigger,
          {
            backgroundColor: colors.inputBg,
            borderColor: error ? colors.error : colors.border,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={label ? `${label} time picker` : 'Time picker'}
      >
        <Clock size={18} color={value ? colors.primary : colors.textMuted} />
        <Text
          style={{
            flex: 1,
            fontSize: 14,
            fontWeight: value ? '600' : '400',
            color: value ? colors.text : colors.textMuted,
          }}
        >
          {value || placeholder}
        </Text>
      </TouchableOpacity>

      {error ? (
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
      ) : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: colors.card, paddingBottom: Math.max(22, safe.bottom + 12) },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={styles.headerRow}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                {label || 'Select Time'}
              </Text>
              <TouchableOpacity onPress={() => setOpen(false)} hitSlop={8}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Preview */}
            <View
              style={[
                styles.previewBox,
                {
                  backgroundColor: candidatePast ? colors.errorSoft : colors.primarySoft,
                  borderColor: candidatePast ? colors.error : colors.primary,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 26,
                  fontWeight: '900',
                  color: candidatePast ? colors.error : colors.primary,
                }}
              >
                {candidateTime}
              </Text>
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '600',
                  color: candidatePast ? colors.error : colors.textSecondary,
                }}
              >
                {candidatePast
                  ? 'This time has already passed today'
                  : isToday
                    ? 'Valid upcoming slot for today'
                    : 'Scheduled meeting time'}
              </Text>
            </View>

            {/* Quick slots */}
            <View style={styles.quickGrid}>
              {QUICK_SLOTS.map((slot) => {
                const disabled =
                  Boolean(disallowPast && isToday && selectedDateIso) &&
                  isTimeInPast(selectedDateIso!, slot);
                const active = candidateTime === slot && !disabled;
                return (
                  <TouchableOpacity
                    key={slot}
                    disabled={disabled}
                    onPress={() => {
                      const p = parseTime12h(slot);
                      if (p) {
                        setHour12(p.hour12);
                        setMinute(p.minute);
                        setPeriod(p.period);
                      }
                    }}
                    style={[
                      styles.quickChip,
                      {
                        backgroundColor: active ? colors.primary : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                        opacity: disabled ? 0.35 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: '700',
                        color: active ? '#ffffff' : colors.textSecondary,
                      }}
                    >
                      {slot}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 3-column selectors */}
            <View style={styles.columns}>
              <View style={styles.col}>
                <Text style={[styles.colLabel, { color: colors.textMuted }]}>HOUR</Text>
                <ScrollView style={styles.colScroll} showsVerticalScrollIndicator={false}>
                  {HOURS_12.map((h) => {
                    const active = hour12 === h;
                    return (
                      <TouchableOpacity
                        key={h}
                        onPress={() => setHour12(h)}
                        style={[
                          styles.optionPill,
                          active && { backgroundColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 15,
                            fontWeight: active ? '800' : '600',
                            color: active ? '#ffffff' : colors.text,
                          }}
                        >
                          {String(h).padStart(2, '0')}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.col}>
                <Text style={[styles.colLabel, { color: colors.textMuted }]}>MIN</Text>
                <ScrollView style={styles.colScroll} showsVerticalScrollIndicator={false}>
                  {MINUTES.map((m) => {
                    const active = minute === m;
                    return (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setMinute(m)}
                        style={[
                          styles.optionPill,
                          active && { backgroundColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 15,
                            fontWeight: active ? '800' : '600',
                            color: active ? '#ffffff' : colors.text,
                          }}
                        >
                          {String(m).padStart(2, '0')}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.colNarrow}>
                <Text style={[styles.colLabel, { color: colors.textMuted }]}>PERIOD</Text>
                {(['AM', 'PM'] as const).map((p) => {
                  const active = period === p;
                  return (
                    <TouchableOpacity
                      key={p}
                      onPress={() => setPeriod(p)}
                      style={[
                        styles.periodPill,
                        {
                          backgroundColor: active ? colors.primary : colors.surface,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '800',
                          color: active ? '#ffffff' : colors.text,
                        }}
                      >
                        {p}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <TouchableOpacity
              disabled={candidatePast}
              onPress={handleConfirm}
              style={[
                styles.confirmBtn,
                { backgroundColor: colors.primary, opacity: candidatePast ? 0.45 : 1 },
              ]}
            >
              <Text style={{ color: '#ffffff', fontSize: 14.5, fontWeight: '800' }}>
                Set Time ({candidateTime})
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  group: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 10 },
  dragHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  previewBox: {
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    gap: 2,
  },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  quickChip: {
    width: '31.8%',
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  columns: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  col: { flex: 1 },
  colNarrow: { width: 78, gap: 8 },
  colLabel: { fontSize: 10.5, fontWeight: '800', textAlign: 'center', marginBottom: 6 },
  colScroll: { maxHeight: 152 },
  optionPill: { paddingVertical: 8, borderRadius: 10, alignItems: 'center', marginBottom: 3 },
  periodPill: {
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  confirmBtn: {
    minHeight: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
