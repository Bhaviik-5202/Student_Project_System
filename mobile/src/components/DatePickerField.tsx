import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useSmartSafeInsets } from './ScreenContainer';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(value?: string | null): Date | null {
  if (!value) return null;
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : startOfDay(parsed);
  }
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  const dt = new Date(y, m, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatDisplayDate(value?: string): string {
  const parsed = parseISODate(value);
  if (!parsed) return '';
  return parsed.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

interface DatePickerFieldProps {
  label?: string;
  value: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  minDate?: Date;
  allowClear?: boolean;
}

export const DatePickerField: React.FC<DatePickerFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Select date',
  required,
  error,
  minDate,
  allowClear = true,
}) => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const today = useMemo(() => startOfDay(new Date()), []);
  const effectiveMin = useMemo(
    () => (minDate ? startOfDay(minDate) : today),
    [minDate, today]
  );

  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<Date>(() => {
    const initial = parseISODate(value);
    if (initial && initial >= effectiveMin) return new Date(initial.getFullYear(), initial.getMonth(), 1);
    return new Date(effectiveMin.getFullYear(), effectiveMin.getMonth(), 1);
  });

  const openPicker = () => {
    const initial = parseISODate(value);
    if (initial && initial >= effectiveMin) {
      setCursor(new Date(initial.getFullYear(), initial.getMonth(), 1));
    } else {
      setCursor(new Date(effectiveMin.getFullYear(), effectiveMin.getMonth(), 1));
    }
    setOpen(true);
  };

  const canGoPrev = useMemo(() => {
    const prevMonthEnd = new Date(cursor.getFullYear(), cursor.getMonth(), 0);
    return prevMonthEnd >= effectiveMin;
  }, [cursor, effectiveMin]);

  const calendarCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<Date | null> = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(year, month, d));
    return cells;
  }, [cursor]);

  const selectedDate = parseISODate(value);
  const selectedIso = selectedDate ? toISODate(selectedDate) : '';
  const todayIso = toISODate(today);

  const applyDate = (d: Date) => {
    const clean = startOfDay(d);
    if (clean < effectiveMin) return;
    onChange(toISODate(clean));
    setOpen(false);
  };

  const presets = [
    { label: 'Today', date: today },
    { label: '+7d', date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7) },
    { label: '+14d', date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 14) },
    { label: '+1m', date: new Date(today.getFullYear(), today.getMonth() + 1, today.getDate()) },
  ].filter((p) => startOfDay(p.date) >= effectiveMin);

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
        accessibilityLabel={label ? `${label} date picker` : 'Date picker'}
      >
        <Calendar size={18} color={value ? colors.primary : colors.textMuted} />
        <Text
          style={{
            flex: 1,
            fontSize: 14,
            fontWeight: value ? '600' : '400',
            color: value ? colors.text : colors.textMuted,
          }}
        >
          {value ? formatDisplayDate(value) : placeholder}
        </Text>
        {allowClear && value ? (
          <TouchableOpacity
            onPress={() => onChange('')}
            hitSlop={10}
            accessibilityLabel="Clear date"
          >
            <X size={16} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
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
                {label || 'Select Date'}
              </Text>
              <TouchableOpacity onPress={() => setOpen(false)} hitSlop={8}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {presets.length > 0 && (
              <View style={styles.presetRow}>
                {presets.map((p) => {
                  const pIso = toISODate(p.date);
                  const active = selectedIso === pIso;
                  return (
                    <TouchableOpacity
                      key={p.label}
                      onPress={() => applyDate(p.date)}
                      style={[
                        styles.presetChip,
                        {
                          backgroundColor: active ? colors.primary : colors.surface,
                          borderColor: active ? colors.primary : colors.border,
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
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <View style={styles.monthBar}>
              <TouchableOpacity
                disabled={!canGoPrev}
                onPress={() =>
                  setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))
                }
                style={[
                  styles.navBtn,
                  {
                    backgroundColor: colors.surface,
                    opacity: canGoPrev ? 1 : 0.35,
                  },
                ]}
              >
                <ChevronLeft size={18} color={colors.text} />
              </TouchableOpacity>
              <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))
                }
                style={[styles.navBtn, { backgroundColor: colors.surface }]}
              >
                <ChevronRight size={18} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.gridRow}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={[styles.weekday, { color: colors.textMuted }]}>
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }
                const iso = toISODate(cell);
                const disabled = cell < effectiveMin;
                const isSelected = iso === selectedIso;
                const isToday = iso === todayIso;
                return (
                  <TouchableOpacity
                    key={iso}
                    disabled={disabled}
                    onPress={() => applyDate(cell)}
                    style={styles.dayCell}
                  >
                    <View
                      style={[
                        styles.dayCircle,
                        isSelected && { backgroundColor: colors.primary },
                        !isSelected && isToday && { borderWidth: 1.5, borderColor: colors.primary },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 13.5,
                          fontWeight: isSelected || isToday ? '800' : '600',
                          color: isSelected
                            ? '#ffffff'
                            : disabled
                              ? colors.textMuted
                              : colors.text,
                          opacity: disabled ? 0.32 : 1,
                        }}
                      >
                        {cell.getDate()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ fontSize: 11.5, color: colors.textMuted, textAlign: 'center', marginTop: 8 }}>
              Past dates before {formatDisplayDate(toISODate(effectiveMin))} are disabled.
            </Text>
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
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  presetChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridRow: { flexDirection: 'row', marginBottom: 4 },
  weekday: { flex: 1, textAlign: 'center', fontSize: 11.5, fontWeight: '700' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', aspectRatio: 1.05, alignItems: 'center', justifyContent: 'center' },
  dayCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
