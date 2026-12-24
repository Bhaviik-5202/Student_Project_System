import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { ChevronLeft, ChevronRight, Clock, MapPin, Plus } from 'lucide-react-native';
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

  const [cursor, setCursor] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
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

  const monthCells = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: Array<{ key: string; day: number | null }> = [];
    for (let i = 0; i < firstDay; i += 1) {
      cells.push({ key: `blank-${i}`, day: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ key: toKey(new Date(y, m, d)), day: d });
    }
    return cells;
  }, [cursor]);

  const displayedMeetings = useMemo(() => {
    if (selectedDay) return meetingsByDay[selectedDay] || [];
    const prefix = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
    return meetings
      .filter((m) => {
        const d = new Date(m.date);
        return !Number.isNaN(d.getTime()) && toKey(d).startsWith(prefix);
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [selectedDay, meetingsByDay, meetings, cursor]);

  const shiftMonth = (delta: number) => {
    setSelectedDay(null);
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Meeting Calendar"
        subtitle={`${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`}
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
          contentStyle={{ paddingBottom: canSchedule ? 88 : Math.max(28, safe.bottom + 16) }}
        >
          <Card style={styles.calCard}>
            <View style={styles.calHeader}>
              <TouchableOpacity
                onPress={() => shiftMonth(-1)}
                style={[styles.navBtn, { backgroundColor: colors.surface }]}
              >
                <ChevronLeft size={18} color={colors.text} />
              </TouchableOpacity>
              <Text style={{ fontSize: 15.5, fontWeight: '800', color: colors.text }}>
                {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
              </Text>
              <TouchableOpacity
                onPress={() => shiftMonth(1)}
                style={[styles.navBtn, { backgroundColor: colors.surface }]}
              >
                <ChevronRight size={18} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((wd) => (
                <Text key={wd} style={[styles.weekCell, { color: colors.textMuted }]}>
                  {wd}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {monthCells.map((cell) => {
                if (cell.day === null) {
                  return <View key={cell.key} style={styles.dayCell} />;
                }
                const count = (meetingsByDay[cell.key] || []).length;
                const isSelected = selectedDay === cell.key;
                const isToday = cell.key === todayKey;
                return (
                  <TouchableOpacity
                    key={cell.key}
                    onPress={() =>
                      setSelectedDay((prev) => (prev === cell.key ? null : cell.key))
                    }
                    style={[
                      styles.dayCell,
                      isToday && !isSelected && {
                        borderWidth: 1,
                        borderColor: colors.primary,
                      },
                      isSelected && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: isSelected || isToday ? '800' : '600',
                        color: isSelected
                          ? '#ffffff'
                          : isToday
                            ? colors.primary
                            : colors.text,
                      }}
                    >
                      {cell.day}
                    </Text>
                    {count > 0 && (
                      <View
                        style={[
                          styles.dot,
                          { backgroundColor: isSelected ? '#ffffff' : colors.primary },
                        ]}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          <View style={styles.listHeader}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
              {selectedDay
                ? `Meetings on ${selectedDay}`
                : `All ${MONTHS[cursor.getMonth()]} Meetings (${displayedMeetings.length})`}
            </Text>
            {selectedDay && (
              <TouchableOpacity onPress={() => setSelectedDay(null)}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>
                  Show month
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {displayedMeetings.length === 0 ? (
            <EmptyState
              title="No meetings scheduled"
              message={
                selectedDay
                  ? 'No sessions scheduled for this date.'
                  : 'No meetings found for this month.'
              }
              actionLabel={canSchedule ? 'Schedule Meeting' : undefined}
              onAction={canSchedule ? () => navigation.navigate('MeetingForm') : undefined}
            />
          ) : (
            <View style={{ gap: 10 }}>
              {displayedMeetings.map((m) => (
                <Card
                  key={m._id || m.id}
                  style={{ gap: 8 }}
                  onPress={() =>
                    navigation.navigate('MeetingDetails', { id: m._id || m.id })
                  }
                >
                  <View style={styles.rowBetween}>
                    <Badge label={m.type || 'meeting'} tone="info" />
                    <StatusBadge status={m.status} />
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                    {m.title}
                  </Text>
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
              ))}
            </View>
          )}
        </ScreenContainer>
      )}

      {canSchedule && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('MeetingForm')}
          style={[
            styles.fab,
            { backgroundColor: colors.primary, bottom: Math.max(16, safe.bottom + 12) },
          ]}
          accessibilityLabel="Schedule meeting"
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.4} />
        </TouchableOpacity>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  calCard: { marginBottom: 14, gap: 10 },
  calHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  navBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  weekRow: { flexDirection: 'row' },
  weekCell: { flex: 1, textAlign: 'center', fontSize: 11.5, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    gap: 2,
  },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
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
