import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FolderKanban,
  MapPin,
  Plus,
} from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { hasPermission } from '../../config/roles';
import { meetingService } from '../../services/meetingService';
import { Meeting } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDate } from '../../utils/formatters';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function toKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const MeetingsCalendarScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const navigation = useNavigation<any>();
  const canSchedule = hasPermission(user?.role, 'schedule_meeting');

  const today = useMemo(() => new Date(), []);
  const todayKey = toKey(today);

  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMeetings = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await meetingService.getAllMeetings();
      setMeetings(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMeetings(false);
    }, [loadMeetings])
  );

  const meetingsByDay = useMemo(() => {
    const map: Record<string, Meeting[]> = {};
    meetings.forEach((m) => {
      if (!m.date) return;
      const d = new Date(m.date);
      if (Number.isNaN(d.getTime())) return;
      const key = toKey(d);
      if (!map[key]) map[key] = [];
      map[key].push(m);
    });
    return map;
  }, [meetings]);

  const monthWeeks = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: Array<{ key: string; day: number | null }> = [];
    for (let i = 0; i < firstDay; i += 1) cells.push({ key: `lead-${i}`, day: null });
    for (let d = 1; d <= daysInMonth; d += 1) cells.push({ key: toKey(new Date(y, m, d)), day: d });
    while (cells.length % 7 !== 0) cells.push({ key: `trail-${cells.length}`, day: null });
    const rows: Array<Array<{ key: string; day: number | null }>> = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [cursor]);

  const selectedDateObj = useMemo(() => {
    const [y, m, d] = selectedDay.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }, [selectedDay]);

  const weekDates = useMemo(() => {
    const start = new Date(
      selectedDateObj.getFullYear(),
      selectedDateObj.getMonth(),
      selectedDateObj.getDate() - selectedDateObj.getDay()
    );
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [selectedDateObj]);

  const displayedMeetings = useMemo(() => {
    if (viewMode === 'day') return meetingsByDay[selectedDay] || [];
    if (viewMode === 'week') {
      const keys = new Set(weekDates.map(toKey));
      return meetings
        .filter((m) => keys.has(toKey(new Date(m.date))))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }
    return meetingsByDay[selectedDay] || [];
  }, [viewMode, selectedDay, meetingsByDay, weekDates, meetings]);

  const statusDotColor = (status?: string) => {
    const s = String(status || '').toLowerCase();
    if (s === 'completed') return colors.success;
    if (s === 'ongoing') return colors.warning;
    if (s === 'cancelled') return colors.error;
    return colors.primary;
  };

  const shift = (delta: number) => {
    if (viewMode === 'month') {
      setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
    } else if (viewMode === 'week') {
      const next = new Date(selectedDateObj);
      next.setDate(next.getDate() + delta * 7);
      setSelectedDay(toKey(next));
      setCursor(new Date(next.getFullYear(), next.getMonth(), 1));
    } else {
      const next = new Date(selectedDateObj);
      next.setDate(next.getDate() + delta);
      setSelectedDay(toKey(next));
      setCursor(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const jumpToday = () => {
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDay(todayKey);
  };

  const headerTitle =
    viewMode === 'month'
      ? `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`
      : viewMode === 'week'
        ? `${weekDates[0].getDate()} – ${weekDates[6].getDate()} ${MONTHS[weekDates[6].getMonth()].slice(0, 3)}`
        : formatDate(selectedDateObj.toISOString());

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Meeting Calendar"
        subtitle={headerTitle}
      />
      {loading && meetings.length === 0 ? (
        <LoadingState message="Loading calendar..." />
      ) : error && meetings.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => loadMeetings(false)} />
        </View>
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => loadMeetings(true)}
          contentStyle={{ paddingBottom: canSchedule ? Math.max(96, safe.bottom + 84) : Math.max(28, safe.bottom + 16) }}
        >
          {/* Month / Week / Day Toggle */}
          <View style={[styles.modeBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {(['month', 'week', 'day'] as const).map((m) => {
              const active = viewMode === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => setViewMode(m)}
                  style={[styles.modePill, active && { backgroundColor: colors.primary }]}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: active ? '#fff' : colors.textSecondary, textTransform: 'capitalize' }}>
                    {m}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Card style={styles.calCard}>
            <View style={styles.calHeader}>
              <TouchableOpacity onPress={() => shift(-1)} style={[styles.navBtn, { backgroundColor: colors.surface }]}>
                <ChevronLeft size={18} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity onPress={jumpToday} style={styles.centerTitle}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>{headerTitle}</Text>
                <Text style={{ fontSize: 10.5, fontWeight: '700', color: colors.primary }}>Tap for Today</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => shift(1)} style={[styles.navBtn, { backgroundColor: colors.surface }]}>
                <ChevronRight size={18} color={colors.text} />
              </TouchableOpacity>
            </View>

            {viewMode === 'month' && (
              <View style={styles.monthWrap}>
                <View style={styles.weekRow}>
                  {WEEKDAYS.map((wd) => (
                    <Text key={wd} style={[styles.weekCell, { color: colors.textMuted }]}>{wd}</Text>
                  ))}
                </View>
                {monthWeeks.map((row, rIdx) => (
                  <View key={`row-${rIdx}`} style={styles.weekGridRow}>
                    {row.map((cell) => {
                      if (cell.day === null) return <View key={cell.key} style={styles.daySlot} />;
                      const dayList = meetingsByDay[cell.key] || [];
                      const isSelected = selectedDay === cell.key;
                      const isToday = cell.key === todayKey;
                      return (
                        <TouchableOpacity
                          key={cell.key}
                          activeOpacity={0.75}
                          onPress={() => setSelectedDay(cell.key)}
                          style={styles.daySlot}
                        >
                          <View
                            style={[
                              styles.dayBadge,
                              isToday && !isSelected && {
                                backgroundColor: colors.primarySoft,
                                borderWidth: 1.5,
                                borderColor: colors.primary,
                              },
                              isSelected && {
                                backgroundColor: colors.primary,
                                shadowColor: colors.primary,
                                shadowOpacity: 0.28,
                                shadowRadius: 6,
                                shadowOffset: { width: 0, height: 2 },
                                elevation: 3,
                              },
                            ]}
                          >
                            <Text
                              style={{
                                fontSize: 13.5,
                                fontWeight: isSelected || isToday ? '800' : '600',
                                color: isSelected ? '#ffffff' : isToday ? colors.primary : colors.text,
                              }}
                            >
                              {cell.day}
                            </Text>
                          </View>
                          <View style={styles.dotRow}>
                            {dayList.slice(0, 3).map((dm, idx) => (
                              <View
                                key={dm._id || idx}
                                style={[
                                  styles.dot,
                                  { backgroundColor: statusDotColor(dm.status) },
                                ]}
                              />
                            ))}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}

            {viewMode === 'week' && (
              <View style={styles.weekStrip}>
                {weekDates.map((d) => {
                  const key = toKey(d);
                  const count = (meetingsByDay[key] || []).length;
                  const isToday = key === todayKey;
                  const isSelected = key === selectedDay;
                  return (
                    <TouchableOpacity
                      key={key}
                      activeOpacity={0.75}
                      onPress={() => setSelectedDay(key)}
                      style={styles.weekDaySlot}
                    >
                      <Text style={{ fontSize: 10.5, fontWeight: '700', color: isSelected ? colors.primary : colors.textMuted }}>
                        {WEEKDAYS[d.getDay()]}
                      </Text>
                      <View
                        style={[
                          styles.weekDayBadge,
                          isToday && !isSelected && {
                            backgroundColor: colors.primarySoft,
                            borderWidth: 1.5,
                            borderColor: colors.primary,
                          },
                          isSelected && {
                            backgroundColor: colors.primary,
                            shadowColor: colors.primary,
                            shadowOpacity: 0.28,
                            shadowRadius: 6,
                            shadowOffset: { width: 0, height: 2 },
                            elevation: 3,
                          },
                        ]}
                      >
                        <Text style={{ fontSize: 14, fontWeight: '800', color: isSelected ? '#fff' : isToday ? colors.primary : colors.text }}>
                          {d.getDate()}
                        </Text>
                      </View>
                      <View style={styles.dotRow}>
                        {count > 0 && (
                          <View style={[styles.dot, { backgroundColor: colors.primary }]} />
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </Card>

          <View style={styles.listHeader}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
              {viewMode === 'week'
                ? `This Week (${displayedMeetings.length})`
                : `Meetings on ${selectedDay} (${displayedMeetings.length})`}
            </Text>
          </View>

          {displayedMeetings.length === 0 ? (
            <EmptyState
              title="No meetings scheduled"
              message="No meetings match this selected date range."
              actionLabel={canSchedule ? 'Schedule Meeting' : undefined}
              onAction={canSchedule ? () => navigation.navigate('MeetingForm') : undefined}
            />
          ) : (
            <View style={{ gap: 10 }}>
              {displayedMeetings.map((m) => {
                const projTitle = m.project && typeof m.project === 'object' ? m.project.title : null;
                return (
                  <Card
                    key={m._id || m.id}
                    style={{ gap: 8 }}
                    onPress={() => navigation.navigate('MeetingDetails', { id: m._id || m.id })}
                  >
                    <View style={styles.rowBetween}>
                      <Badge label={m.type || 'meeting'} tone="info" />
                      <StatusBadge status={m.status} />
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>{m.title}</Text>
                    {projTitle ? (
                      <View style={styles.metaRow}>
                        <FolderKanban size={13} color={colors.purple} />
                        <Text style={{ fontSize: 12, fontWeight: '700', color: colors.purple }} numberOfLines={1}>
                          {projTitle}
                        </Text>
                      </View>
                    ) : null}
                    <View style={styles.metaRow}>
                      <Clock size={13} color={colors.textMuted} />
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        {formatDate(m.date)} {m.time ? `• ${m.time}` : ''}
                      </Text>
                    </View>
                    <View style={styles.metaRow}>
                      <MapPin size={13} color={colors.textMuted} />
                      <Text style={{ fontSize: 12, color: colors.textSecondary }} numberOfLines={1}>
                        {m.location || 'Online'}
                      </Text>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </ScreenContainer>
      )}

      {canSchedule && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('MeetingForm')}
          style={[styles.fab, { backgroundColor: colors.primary, bottom: Math.max(18, safe.bottom + 14) }]}
          accessibilityLabel="Schedule meeting"
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.4} />
        </TouchableOpacity>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  modeBar: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 4,
    gap: 4,
    marginBottom: 12,
  },
  modePill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 9 },
  calCard: { marginBottom: 14, gap: 10 },
  calHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  centerTitle: { alignItems: 'center' },
  navBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  weekRow: { flexDirection: 'row', marginBottom: 4 },
  weekCell: { flex: 1, textAlign: 'center', fontSize: 11.5, fontWeight: '700', paddingVertical: 4 },
  monthWrap: { gap: 4 },
  weekGridRow: { flexDirection: 'row', alignItems: 'center' },
  daySlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
    gap: 3,
    minHeight: 48,
  },
  dayBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotRow: { flexDirection: 'row', gap: 3, height: 6, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  weekStrip: { flexDirection: 'row', gap: 2, paddingVertical: 4 },
  weekDaySlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  weekDayBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fab: {
    position: 'absolute',
    right: 16,
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
