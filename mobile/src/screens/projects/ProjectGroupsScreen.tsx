import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { UserCheck, Users } from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  ProgressBar,
  SearchBar,
  StatusBadge,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { projectService } from '../../services/projectService';
import { Project } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';

export const ProjectGroupsScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const navigation = useNavigation<any>();

  const [groups, setGroups] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const loadGroups = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await projectService.getProjectGroups();
      setGroups(list);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadGroups(false);
    }, [loadGroups])
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => {
      const guideName =
        g.guide && typeof g.guide === 'object' ? g.guide.name || '' : String(g.guide || '');
      const memberHit = Array.isArray(g.members)
        ? g.members.some((m) =>
            typeof m === 'object'
              ? `${m.name || ''} ${m.email || ''} ${m.enrollmentNumber || ''}`
                  .toLowerCase()
                  .includes(q)
              : String(m).toLowerCase().includes(q)
          )
        : false;
      return (
        (g.title || '').toLowerCase().includes(q) ||
        (g.code || '').toLowerCase().includes(q) ||
        guideName.toLowerCase().includes(q) ||
        memberHit
      );
    });
  }, [groups, search]);

  const withGuideCount = groups.filter((g) => Boolean(g.guide)).length;
  const avgProgress =
    groups.length > 0
      ? Math.round(
          groups.reduce((sum, g) => sum + (Number(g.progress) || 0), 0) / groups.length
        )
      : 0;

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Project Groups"
        subtitle={`${filtered.length} team${filtered.length === 1 ? '' : 's'}`}
      />
      <View style={styles.headerPad}>
        <Card style={styles.strip}>
          <View style={styles.cell}>
            <Text style={[styles.cellVal, { color: colors.text }]}>{groups.length}</Text>
            <Text style={[styles.cellLbl, { color: colors.textMuted }]}>Groups</Text>
          </View>
          <View style={[styles.div, { backgroundColor: colors.divider }]} />
          <View style={styles.cell}>
            <Text style={[styles.cellVal, { color: colors.primary }]}>{withGuideCount}</Text>
            <Text style={[styles.cellLbl, { color: colors.textMuted }]}>With Guide</Text>
          </View>
          <View style={[styles.div, { backgroundColor: colors.divider }]} />
          <View style={styles.cell}>
            <Text style={[styles.cellVal, { color: colors.success }]}>{avgProgress}%</Text>
            <Text style={[styles.cellLbl, { color: colors.textMuted }]}>Avg Done</Text>
          </View>
        </Card>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search by project, guide, name, or enrollment no..."
        />
      </View>

      {loading && groups.length === 0 ? (
        <LoadingState message="Loading project groups..." />
      ) : error && groups.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => loadGroups(false)} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: Math.max(28, safe.bottom + 16) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadGroups(true)}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => {
            const guideName =
              item.guide && typeof item.guide === 'object'
                ? item.guide.name || item.guide.email
                : 'Not assigned';
            const members = Array.isArray(item.members) ? item.members : [];
            return (
              <Card
                style={{ gap: 9 }}
                onPress={() =>
                  navigation.navigate('ProjectDetails', {
                    id: item._id || item.id,
                    title: item.title,
                  })
                }
              >
                <View style={styles.rowBetween}>
                  <Badge label={item.code || 'PRJ'} tone="primary" />
                  <StatusBadge status={item.status} />
                </View>
                <Text style={{ fontSize: 15.5, fontWeight: '800', color: colors.text }} numberOfLines={2}>
                  {item.title}
                </Text>
                <View style={styles.metaRow}>
                  <UserCheck size={14} color={colors.purple} />
                  <Text style={{ fontSize: 12.5, color: colors.textSecondary, flex: 1 }} numberOfLines={1}>
                    Guide: {guideName}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <Users size={14} color={colors.info} />
                  <Text style={{ fontSize: 12.5, color: colors.textSecondary, flex: 1 }} numberOfLines={2}>
                    {members.length === 0
                      ? 'No team members assigned'
                      : members
                          .map((m) =>
                            typeof m === 'object'
                              ? m.enrollmentNumber
                                ? `${m.name} (${m.enrollmentNumber})`
                                : m.name || m.email
                              : String(m)
                          )
                          .join(', ')}
                  </Text>
                </View>
                <View style={{ gap: 4 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 11.5, color: colors.textMuted, fontWeight: '600' }}>
                      Progress
                    </Text>
                    <Text style={{ fontSize: 11.5, color: colors.primary, fontWeight: '800' }}>
                      {item.progress ?? 0}%
                    </Text>
                  </View>
                  <ProgressBar value={item.progress ?? 0} height={6} />
                </View>
              </Card>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              title="No project groups found"
              message="No collaborative project teams match your filter."
            />
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerPad: { paddingHorizontal: 14, paddingTop: 12, gap: 10 },
  strip: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  cell: { flex: 1, alignItems: 'center', gap: 2 },
  cellVal: { fontSize: 18, fontWeight: '900' },
  cellLbl: { fontSize: 11, fontWeight: '600' },
  div: { width: StyleSheet.hairlineWidth, height: 30 },
  list: { padding: 14, paddingTop: 6, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
});
