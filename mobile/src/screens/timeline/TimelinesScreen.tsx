import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, Circle, Flag, Plus, Trash2, X } from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { KeyboardModalSheet } from '../../components/KeyboardModalBackdrop';
import { AppHeader } from '../../components/AppHeader';
import { DatePickerField, parseISODate, toISODate } from '../../components/DatePickerField';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InputField,
  LoadingState,
  ProgressBar,
  SelectPickerField,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { hasPermission } from '../../config/roles';
import { timelineService } from '../../services/timelineService';
import { projectService } from '../../services/projectService';
import { Milestone, Project, Timeline } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDate } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'Timelines'>;

export const TimelinesScreen: React.FC<Props> = ({ route }) => {
  const initialProjectId = route.params?.projectId || '';
  const initialMode: 'timeline' | 'milestone' =
    route.params?.mode === 'timeline' ? 'timeline' : 'milestone';
  const { user } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const canManage = hasPermission(user?.role, 'manage_timelines');

  const [viewMode, setViewMode] = useState<'timeline' | 'milestone'>(initialMode);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectId);
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mDueDate, setMDueDate] = useState(() => toISODate(new Date()));
  const [mErrors, setMErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const projRes = await projectService.getAllProjects({ limit: 50 });
        setProjects(projRes.projects);

        const targetId =
          selectedProjectId ||
          projRes.projects[0]?._id ||
          projRes.projects[0]?.id ||
          '';
        if (!selectedProjectId && targetId) {
          setSelectedProjectId(targetId);
        }

        if (targetId) {
          try {
            const tl = await timelineService.getByProject(targetId);
            setTimeline(tl);
          } catch {
            setTimeline(null);
          }
        } else {
          setTimeline(null);
        }
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedProjectId]
  );

  useEffect(() => {
    if (route.params?.mode === 'timeline' || route.params?.mode === 'milestone') {
      setViewMode(route.params.mode);
    }
  }, [route.params?.mode]);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const timelineId = timeline && !Array.isArray(timeline) ? timeline._id || timeline.id || '' : '';
  const milestones: Milestone[] =
    timeline && !Array.isArray(timeline) && Array.isArray(timeline.milestones)
      ? timeline.milestones
      : [];
  const completedCount = milestones.filter((m) => m.completed).length;
  const pct = milestones.length > 0 ? Math.round((completedCount / milestones.length) * 100) : 0;

  const handleToggleMilestone = async (index: number) => {
    if (!canManage || !timelineId) return;
    const updated = milestones.map((m, idx) =>
      idx === index ? { ...m, completed: !m.completed } : m
    );
    try {
      await timelineService.update(timelineId, {
        milestones: updated,
      });
      await loadData(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    }
  };

  const handleAddMilestone = async () => {
    const errs: Record<string, string> = {};
    if (!mTitle.trim()) errs.title = 'Milestone title is required.';
    if (!mDueDate.trim()) {
      errs.dueDate = 'Please select a due date.';
    } else {
      const parsed = parseISODate(mDueDate);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (!parsed || parsed < today) {
        errs.dueDate = 'Due date cannot be in the past.';
      }
    }
    setMErrors(errs);
    if (Object.keys(errs).length > 0 || !selectedProjectId) return;

    setSaving(true);
    try {
      const nextMilestone: Milestone = {
        title: mTitle.trim(),
        description: mDesc.trim() || undefined,
        dueDate: mDueDate.trim(),
        completed: false,
      };
      if (timelineId) {
        const res = await timelineService.update(timelineId, {
          milestones: [...milestones, nextMilestone],
        });
        if (!res.success) {
          throw new Error(res.message || 'Failed to save milestone.');
        }
        if (res.data && !Array.isArray(res.data)) {
          setTimeline(res.data);
        }
      } else {
        const res = await timelineService.create({
          project: selectedProjectId,
          milestones: [nextMilestone],
        });
        if (!res.success) {
          throw new Error(res.message || 'Failed to create timeline.');
        }
        if (res.data && !Array.isArray(res.data)) {
          setTimeline(res.data);
        }
      }
      setModalOpen(false);
      setMTitle('');
      setMDesc('');
      setMDueDate(toISODate(new Date()));
      setMErrors({});
      await loadData(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMilestone = (index: number) => {
    if (!canManage || !timelineId) return;
    Alert.alert('Remove Milestone', 'Delete this milestone?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const updated = milestones.filter((_, idx) => idx !== index);
            await timelineService.update(timelineId, {
              milestones: updated,
            });
            await loadData(true);
          } catch (err) {
            Alert.alert('Error', getErrorMessage(err));
          }
        },
      },
    ]);
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title={viewMode === 'timeline' ? 'Project Timeline' : 'Milestones'}
        subtitle={viewMode === 'timeline' ? 'Chronological roadmap' : 'Checkpoints & deliverables'}
      />

      {loading && projects.length === 0 ? (
        <LoadingState message="Loading project milestones..." />
      ) : error && projects.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => loadData(false)} />
        </View>
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          contentStyle={{ paddingBottom: 88 }}
        >
          <View style={[styles.modeBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {(['timeline', 'milestone'] as const).map((m) => {
              const active = viewMode === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => setViewMode(m)}
                  style={[
                    styles.modePill,
                    active && { backgroundColor: colors.primary },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '700',
                      color: active ? '#ffffff' : colors.textSecondary,
                    }}
                  >
                    {m === 'timeline' ? 'Timeline' : 'Milestones'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {projects.length > 0 && (
            <SelectPickerField
              label="Select Project"
              value={selectedProjectId}
              onSelect={setSelectedProjectId}
              options={projects.map((p) => ({
                label: p.title,
                value: p._id || p.id || '',
                subtitle: p.code,
              }))}
            />
          )}

          {milestones.length > 0 && (
            <Card style={styles.summaryCard}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                  Milestone Completion
                </Text>
                <Badge label={`${completedCount} / ${milestones.length} Done`} tone="success" />
              </View>
              <ProgressBar value={pct} height={9} color={colors.success} />
            </Card>
          )}

          {milestones.length === 0 ? (
            <EmptyState
              title="No milestones yet"
              message="No milestones have been defined for this project."
              actionLabel={canManage && selectedProjectId ? 'Add Milestone' : undefined}
              onAction={canManage && selectedProjectId ? () => setModalOpen(true) : undefined}
            />
          ) : (
            <View style={{ gap: 10 }}>
              {milestones.map((m, idx) => (
                <Card key={m._id || `${m.title}-${idx}`} style={styles.mCard}>
                  <TouchableOpacity
                    disabled={!canManage}
                    onPress={() => handleToggleMilestone(idx)}
                    style={styles.mRow}
                  >
                    {m.completed ? (
                      <CheckCircle2 size={22} color={colors.success} />
                    ) : (
                      <Circle size={22} color={colors.textMuted} />
                    )}
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: '800',
                          color: colors.text,
                          textDecorationLine: m.completed ? 'line-through' : 'none',
                        }}
                      >
                        {m.title}
                      </Text>
                      {m.description ? (
                        <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 3 }}>
                          {m.description}
                        </Text>
                      ) : null}
                      {m.dueDate ? (
                        <View style={styles.dueRow}>
                          <Flag size={12} color={colors.warning} />
                          <Text style={{ fontSize: 12, color: colors.textMuted, fontWeight: '600' }}>
                            Due: {formatDate(m.dueDate)}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    {canManage && (
                      <TouchableOpacity onPress={() => handleDeleteMilestone(idx)}>
                        <Trash2 size={17} color={colors.error} />
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                </Card>
              ))}
            </View>
          )}
        </ScreenContainer>
      )}

      {canManage && selectedProjectId ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setModalOpen(true)}
          style={[styles.fab, { backgroundColor: colors.primary, bottom: Math.max(16, safe.bottom + 12) }]}
          accessibilityLabel="Add milestone"
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.4} />
        </TouchableOpacity>
      ) : null}

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <KeyboardModalSheet onClose={() => setModalOpen(false)}>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
                Add Milestone
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField
              label="Milestone Title"
              required
              value={mTitle}
              onChangeText={(v) => {
                setMTitle(v);
                setMErrors((p) => { const n = { ...p }; delete n.title; return n; });
              }}
              error={mErrors.title}
              placeholder="e.g. Architecture & SRS Submission"
            />
            <InputField
              label="Description"
              value={mDesc}
              onChangeText={setMDesc}
              placeholder="Deliverables expected..."
              multiline
              style={{ minHeight: 70, textAlignVertical: 'top' }}
            />
            <DatePickerField
              label="Due Date"
              required
              value={mDueDate}
              onChange={(iso) => {
                setMDueDate(iso);
                setMErrors((p) => { const n = { ...p }; delete n.dueDate; return n; });
              }}
              error={mErrors.dueDate}
              allowClear={false}
              placeholder="Select due date"
            />
            <Button title="Save Milestone" onPress={handleAddMilestone} loading={saving} />
        </KeyboardModalSheet>
      </Modal>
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
  modePill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
  },
  summaryCard: { marginBottom: 14, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  mCard: { padding: 14 },
  mRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  dueRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 10 },
  dragHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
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
