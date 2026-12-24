import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Calendar, Clock, MapPin, Plus, Users } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  SearchBar,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { hasPermission } from '../../config/roles';
import { meetingService } from '../../services/meetingService';
import { Meeting } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDate } from '../../utils/formatters';

const STATUS_FILTERS = ['All', 'upcoming', 'ongoing', 'completed', 'cancelled'];

export const MeetingsListScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();

  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const canSchedule = hasPermission(user?.role, 'schedule_meeting');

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meetings.filter((m) => {
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (!q) return true;
      const projTitle =
        m.project && typeof m.project === 'object' ? m.project.title || '' : '';
      return (
        m.title.toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q) ||
        (m.location || '').toLowerCase().includes(q) ||
        (m.type || '').toLowerCase().includes(q) ||
        projTitle.toLowerCase().includes(q)
      );
    });
  }, [meetings, search, statusFilter]);

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Meetings"
        subtitle={`${filtered.length} session${filtered.length === 1 ? '' : 's'} • Consultations & Reviews`}
      />

      <View style={styles.filterHeader}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search meetings or location..."
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {STATUS_FILTERS.map((s) => {
            const active = statusFilter === s;
            return (
              <TouchableOpacity
                key={s}
                onPress={() => setStatusFilter(s)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? '#ffffff' : colors.textSecondary,
                    textTransform: 'capitalize',
                  }}
                >
                  {s}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading && meetings.length === 0 ? (
        <LoadingState message="Loading meetings..." />
      ) : error && meetings.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => loadMeetings(false)} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadMeetings(true)}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <Card
              style={{ gap: 10 }}
              onPress={() =>
                navigation.navigate('MeetingDetails', { id: item._id || item.id })
              }
            >
              <View style={styles.rowBetween}>
                <Badge label={item.type || 'meeting'} tone="info" />
                <StatusBadge status={item.status} />
              </View>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                {item.title}
              </Text>
              {item.description ? (
                <Text style={{ fontSize: 13, color: colors.textMuted }} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}
              <View style={[styles.metaBar, { borderTopColor: colors.divider }]}>
                <View style={styles.metaItem}>
                  <Calendar size={14} color={colors.primary} />
                  <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '600' }}>
                    {formatDate(item.date)}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Clock size={14} color={colors.textMuted} />
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {item.time || 'TBD'}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <MapPin size={14} color={colors.textMuted} />
                  <Text style={{ fontSize: 12, color: colors.textSecondary }} numberOfLines={1}>
                    {item.location || 'Online'}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Users size={14} color={colors.textMuted} />
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {item.participants?.length || 0}
                  </Text>
                </View>
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No meetings found"
              message="Scheduled review sessions and team consultations will appear here."
              actionLabel={canSchedule ? 'Schedule Meeting' : undefined}
              onAction={canSchedule ? () => navigation.navigate('MeetingForm') : undefined}
            />
          }
        />
      )}

      {canSchedule && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('MeetingForm')}
          style={[styles.fab, { backgroundColor: colors.primary }]}
          accessibilityLabel="Schedule meeting"
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.4} />
        </TouchableOpacity>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  filterHeader: { paddingHorizontal: 14, paddingTop: 12 },
  chipRow: { gap: 8, paddingBottom: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  listContent: { padding: 14, paddingTop: 4, paddingBottom: 162, gap: 11 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 90,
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
