import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Archive, FolderKanban, Plus, UserCheck, Users } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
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
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { hasPermission } from '../../config/roles';
import { projectService } from '../../services/projectService';
import { Project } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';

const STATUS_FILTERS = [
  { label: 'All', value: 'All' },
  { label: 'Assigned', value: 'assigned' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Under Review', value: 'under_review' },
  { label: 'Completed', value: 'completed' },
  { label: 'Planning', value: 'planning' },
];

export const ProjectsListScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const canCreate = hasPermission(user?.role, 'create_project');

  const fetchProjects = useCallback(
    async (targetPage = 1, mode: 'initial' | 'refresh' | 'more' = 'initial') => {
      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      setError(null);

      try {
        const res = await projectService.getAllProjects({
          page: targetPage,
          limit: 12,
          search: search.trim() || undefined,
          status: statusFilter,
          isArchived: showArchived,
        });
        setProjects((prev) =>
          targetPage === 1 ? res.projects : [...prev, ...res.projects]
        );
        setPage(targetPage);
        setTotalPages(res.totalPages || 1);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load projects.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [search, statusFilter, showArchived]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjects(1, 'initial');
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchProjects]);

  const handleLoadMore = () => {
    if (!loadingMore && !loading && page < totalPages) {
      fetchProjects(page + 1, 'more');
    }
  };

  const renderProjectCard = ({ item }: { item: Project }) => {
    const guideName =
      item.guide && typeof item.guide === 'object'
        ? item.guide.name
        : 'Unassigned';
    const memberCount = Array.isArray(item.members) ? item.members.length : 0;

    return (
      <Card
        style={styles.projectCard}
        onPress={() =>
          navigation.navigate('ProjectDetails', {
            id: item._id || item.id,
            title: item.title,
          })
        }
      >
        <View style={styles.cardTopRow}>
          <View style={styles.badgesWrap}>
            <Badge label={item.code || 'PRJ'} tone="primary" />
            <Badge label={item.projectType || 'Project'} tone="purple" />
          </View>
          <StatusBadge status={item.status} />
        </View>

        <Text style={[styles.projectTitle, { color: colors.text }]} numberOfLines={2}>
          {item.title}
        </Text>

        {item.description ? (
          <Text
            style={[styles.projectDesc, { color: colors.textMuted }]}
            numberOfLines={2}
          >
            {item.description}
          </Text>
        ) : null}

        <View style={styles.progressRow}>
          <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>
            Progress
          </Text>
          <Text style={[styles.progressVal, { color: colors.primary }]}>
            {item.progress ?? 0}%
          </Text>
        </View>
        <ProgressBar value={item.progress ?? 0} height={6} />

        <View style={[styles.metaFooter, { borderTopColor: colors.divider }]}>
          <View style={styles.metaItem}>
            <UserCheck size={14} color={colors.textMuted} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
              {guideName}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Users size={14} color={colors.textMuted} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {memberCount} member{memberCount === 1 ? '' : 's'}
            </Text>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Projects"
        subtitle={showArchived ? 'Archived Catalog' : 'Active Academic Projects'}
        rightAction={
          user?.role === 'admin' ? (
            <TouchableOpacity
              onPress={() => setShowArchived((v) => !v)}
              style={[
                styles.headerBtn,
                { backgroundColor: showArchived ? colors.warningSoft : colors.surface },
              ]}
              accessibilityLabel="Toggle archived projects"
            >
              <Archive
                size={18}
                color={showArchived ? colors.warning : colors.text}
              />
            </TouchableOpacity>
          ) : undefined
        }
      />

      <View style={styles.filterHeader}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search title, code, or department..."
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.value;
            return (
              <TouchableOpacity
                key={f.value}
                onPress={() => setStatusFilter(f.value)}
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
                  }}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading && projects.length === 0 ? (
        <LoadingState message="Loading projects..." />
      ) : error && projects.length === 0 ? (
        <View style={styles.padded}>
          <ErrorState message={error} onRetry={() => fetchProjects(1, 'initial')} />
        </View>
      ) : (
        <FlatList
          data={projects}
          keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
          renderItem={renderProjectCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchProjects(1, 'refresh')}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          ListEmptyComponent={
            <EmptyState
              title="No projects found"
              message={
                search || statusFilter !== 'All'
                  ? 'Try adjusting your search or status filter.'
                  : 'No projects are currently assigned.'
              }
              actionLabel={canCreate ? 'Create Project' : undefined}
              onAction={canCreate ? () => navigation.navigate('ProjectForm') : undefined}
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={{ paddingVertical: 14 }}>
                <LoadingState message="Loading more..." compact />
              </View>
            ) : undefined
          }
        />
      )}

      {canCreate && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('ProjectForm')}
          style={[styles.fab, { backgroundColor: colors.primary }]}
          accessibilityLabel="Create new project"
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.4} />
        </TouchableOpacity>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterHeader: { paddingHorizontal: 14, paddingTop: 12 },
  chipRow: { gap: 8, paddingBottom: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  listContent: { padding: 14, paddingTop: 4, paddingBottom: 162, gap: 11 },
  padded: { padding: 14 },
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
  projectCard: { gap: 10 },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  projectTitle: { fontSize: 16, fontWeight: '800', lineHeight: 22 },
  projectDesc: { fontSize: 13, lineHeight: 18 },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  metaLabel: { fontSize: 12, fontWeight: '700' },
  progressVal: { fontSize: 12, fontWeight: '800' },
  metaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    marginTop: 2,
    gap: 10,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  metaText: { fontSize: 12, fontWeight: '600', flex: 1 },
});
