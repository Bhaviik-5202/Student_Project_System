import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, Circle, Edit2, Flag, Plus, Trash2, X } from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { KeyboardModalSheet } from '../../components/KeyboardModalBackdrop';
import { AppHeader } from '../../components/AppHeader';
import { StatusPopup, StatusPopupType } from '../../components/StatusPopup';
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

function getMilestoneStatus(m: Milestone): 'completed' | 'overdue' | 'upcoming' {
  if (m.completed) return 'completed';
  if (!m.dueDate) return 'upcoming';
  const d = new Date(m.dueDate);
  if (Number.isNaN(d.getTime())) return 'upcoming';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return d < today ? 'overdue' : 'upcoming';
}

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
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mDueDate, setMDueDate] = useState(() => toISODate(new Date()));
  const [mErrors, setMErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [popup, setPopup] = useState<{
    visible: boolean;
    type: StatusPopupType;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm?: () => void;
  }>({ visible: false, type: 'info', title: '', message: '' });

  const closePopup = () => setPopup({ visible: false, type: 'info', title: '', message: '' });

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
    void loadData(false);
  }, [loadData]);

  const timelineId = timeline && !Array.isArray(timeline) ? timeline._id || timeline.id || '' : '';
  const milestones: Milestone[] = useMemo(
    () =>
      timeline && !Array.isArray(timeline) && Array.isArray(timeline.milestones)
        ? timeline.milestones
        : [],
    [timeline]
  );

  const sortedTimelineItems = useMemo(
    () =>
      milestones
        .map((m, origIndex) => ({ m, origIndex }))
        .sort((a, b) => {
          const ta = a.m.dueDate ? new Date(a.m.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
          const tb = b.m.dueDate ? new Date(b.m.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
          return ta - tb;
        }),
    [milestones]
  );

  const completedCount = milestones.filter((m) => m.completed).length;
  const overdueCount = milestones.filter((m) => getMilestoneStatus(m) === 'overdue').length;
  const pct = milestones.length > 0 ? Math.round((completedCount / milestones.length) * 100) : 0;
  const selectedProject = projects.find((p) => (p._id || p.id) === selectedProjectId);

  const openAddModal = () => {
    setEditingIndex(null);
    setMTitle('');
    setMDesc('');
    setMDueDate(toISODate(new Date()));
    setMErrors({});
    setModalOpen(true);
  };

  const openEditModal = (idx: number) => {
    const m = milestones[idx];
    if (!m) return;
    setEditingIndex(idx);
    setMTitle(m.title || '');
    setMDesc(m.description || '');
    setMDueDate(m.dueDate ? toISODate(new Date(m.dueDate)) : toISODate(new Date()));
    setMErrors({});
    setModalOpen(true);
  };

  const handleToggleMilestone = async (index: number) => {
    if (!canManage || !timelineId) return;
    const updated = milestones.map((m, idx) =>
      idx === index ? { ...m, completed: !m.completed } : m
    );
    try {
      await timelineService.update(timelineId, { milestones: updated });
      await loadData(true);
    } catch (err) {
      setPopup({ visible: true, type: 'error', title: 'Update Failed', message: getErrorMessage(err) });
    }
  };

  const handleSaveMilestone = async () => {
    const errs: Record<string, string> = {};
    if (!mTitle.trim()) errs.title = 'Milestone title is required.';
    if (!mDueDate.trim()) {
      errs.dueDate = 'Please select a due date.';
    } else if (editingIndex === null) {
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
      let nextMilestones: Milestone[];
      if (editingIndex !== null) {
        nextMilestones = milestones.map((m, idx) =>
          idx === editingIndex
            ? {
                ...m,
                title: mTitle.trim(),
                description: mDesc.trim() || undefined,
                dueDate: mDueDate.trim(),
              }
            : m
        );
      } else {
        nextMilestones = [
          ...milestones,
          {
            title: mTitle.trim(),
            description: mDesc.trim() || undefined,
            dueDate: mDueDate.trim(),
            completed: false,
          },
        ];
      }

      if (timelineId) {
        const res = await timelineService.update(timelineId, { milestones: nextMilestones });
        if (!res.success) throw new Error(res.message || 'Failed to save milestone.');
        if (res.data && !Array.isArray(res.data)) setTimeline(res.data);
      } else {
        const res = await timelineService.create({
          project: selectedProjectId,
          milestones: nextMilestones,
        });
        if (!res.success) throw new Error(res.message || 'Failed to create timeline.');
        if (res.data && !Array.isArray(res.data)) setTimeline(res.data);
      }
      setModalOpen(false);
      setEditingIndex(null);
      await loadData(true);
    } catch (err) {
      setPopup({ visible: true, type: 'error', title: 'Save Failed', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMilestone = (index: number) => {
    if (!canManage || !timelineId) return;
    setPopup({
      visible: true,
      type: 'error',
      title: 'Delete Milestone?',
      message: `Remove "${milestones[index]?.title || 'this milestone'}"?`,
      cancelLabel: 'Cancel',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        closePopup();
        try {
          const updated = milestones.filter((_, idx) => idx !== index);
          await timelineService.update(timelineId, { milestones: updated });
          await loadData(true);
        } catch (err) {
          setPopup({ visible: true, type: 'error', title: 'Delete Failed', message: getErrorMessage(err) });
        }
      },
    });
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title={viewMode === 'timeline' ? 'Project Timeline' : 'Milestones'}
        subtitle={viewMode === 'timeline' ? 'Chronological roadmap & deadlines' : 'Checkpoints & deliverables'}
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
          contentStyle={{ paddingBottom: Math.max(96, safe.bottom + 84) }}
        >
          <View style={[styles.modeBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {(['timeline', 'milestone'] as const).map((m) => {
              const active = viewMode === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => setViewMode(m)}
                  style={[styles.modePill, active && { backgroundColor: colors.primary }]}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: active ? '#ffffff' : colors.textSecondary }}>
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

          {selectedProject && (
            <Card style={styles.summaryCard}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 14.5, fontWeight: '800', color: colors.text, flex: 1 }} numberOfLines={1}>
                  {selectedProject.title}
                </Text>
                <Badge label={`${pct}% Done`} tone={pct === 100 ? 'success' : 'primary'} />
              </View>
              <ProgressBar value={pct} height={9} color={pct === 100 ? colors.success : colors.primary} />
              <View style={styles.kpiRow}>
                <Badge label={`${completedCount}/${milestones.length} Complete`} tone="success" />
                {overdueCount > 0 ? <Badge label={`${overdueCount} Overdue`} tone="error" /> : null}
                <Badge label={`Project Progress: ${selectedProject.progress ?? 0}%`} tone="info" />
              </View>
            </Card>
          )}

          {milestones.length === 0 ? (
            <EmptyState
              title="No milestones yet"
              message="No milestones or timeline events have been defined for this project."
              actionLabel={canManage && selectedProjectId ? 'Add Milestone' : undefined}
              onAction={canManage && selectedProjectId ? openAddModal : undefined}
            />
          ) : viewMode === 'timeline' ? (
            <View style={{ gap: 0 }}>
              {sortedTimelineItems.map(({ m, origIndex }, i) => {
                const status = getMilestoneStatus(m);
                const dotColor =
                  status === 'completed'
                    ? colors.success
                    : status === 'overdue'
                      ? colors.error
                      : colors.primary;
                const isLast = i === sortedTimelineItems.length - 1;
                return (
                  <View key={m._id || `${m.title}-${origIndex}`} style={styles.tlRow}>
                    <View style={styles.tlRail}>
                      <View style={[styles.tlDot, { backgroundColor: dotColor }]} />
                      {!isLast && <View style={[styles.tlLine, { backgroundColor: colors.border }]} />}
                    </View>
                    <Card style={styles.tlCard}>
                      <View style={styles.rowBetween}>
                        <Text style={{ fontSize: 14.5, fontWeight: '800', color: colors.text, flex: 1 }}>
                          {m.title}
                        </Text>
                        <Badge
                          label={status}
                          tone={status === 'completed' ? 'success' : status === 'overdue' ? 'error' : 'info'}
                        />
                      </View>
                      {m.description ? (
                        <Text style={{ fontSize: 12.5, color: colors.textSecondary, marginTop: 3 }}>
                          {m.description}
                        </Text>
                      ) : null}
                      <View style={[styles.rowBetween, { marginTop: 8 }]}>
                        <View style={styles.dueRow}>
                          <Flag size={12} color={dotColor} />
                          <Text style={{ fontSize: 12, color: colors.textMuted, fontWeight: '600' }}>
                            Due: {formatDate(m.dueDate)}
                          </Text>
                        </View>
                        {canManage && (
                          <View style={{ flexDirection: 'row', gap: 10 }}>
                            <TouchableOpacity onPress={() => handleToggleMilestone(origIndex)}>
                              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.primary }}>
                                {m.completed ? 'Reopen' : 'Mark Done'}
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => openEditModal(origIndex)}>
                              <Edit2 size={14} color={colors.textSecondary} />
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </Card>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {milestones.map((m, idx) => {
                const status = getMilestoneStatus(m);
                return (
                  <Card key={m._id || `${m.title}-${idx}`} style={styles.mCard}>
                    <TouchableOpacity
                      disabled={!canManage}
                      onPress={() => handleToggleMilestone(idx)}
                      style={styles.mRow}
                    >
                      {m.completed ? (
                        <CheckCircle2 size={22} color={colors.success} />
                      ) : (
                        <Circle size={22} color={status === 'overdue' ? colors.error : colors.textMuted} />
                      )}
                      <View style={{ flex: 1 }}>
                        <View style={styles.rowBetween}>
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: '800',
                              color: colors.text,
                              flex: 1,
                              textDecorationLine: m.completed ? 'line-through' : 'none',
                            }}
                          >
                            {m.title}
                          </Text>
                          {status === 'overdue' && <Badge label="Overdue" tone="error" />}
                        </View>
                        {m.description ? (
                          <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 3 }}>
                            {m.description}
                          </Text>
                        ) : null}
                        {m.dueDate ? (
                          <View style={styles.dueRow}>
                            <Flag size={12} color={status === 'overdue' ? colors.error : colors.warning} />
                            <Text style={{ fontSize: 12, color: colors.textMuted, fontWeight: '600' }}>
                              Due: {formatDate(m.dueDate)}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                    {canManage && (
                      <View style={styles.cardActions}>
                        <TouchableOpacity onPress={() => openEditModal(idx)} style={styles.iconLink}>
                          <Edit2 size={14} color={colors.primary} />
                          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleDeleteMilestone(idx)} style={styles.iconLink}>
                          <Trash2 size={14} color={colors.error} />
                          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.error }}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </Card>
                );
              })}
            </View>
          )}
        </ScreenContainer>
      )}

      {canManage && selectedProjectId ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={openAddModal}
          style={[styles.fab, { backgroundColor: colors.primary, bottom: Math.max(18, safe.bottom + 14) }]}
          accessibilityLabel="Add milestone"
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.4} />
        </TouchableOpacity>
      ) : null}

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <KeyboardModalSheet onClose={() => setModalOpen(false)}>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
              {editingIndex !== null ? 'Edit Milestone' : 'Add Milestone'}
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
            minDate={editingIndex !== null ? new Date(2020, 0, 1) : undefined}
            error={mErrors.dueDate}
            allowClear={false}
            placeholder="Select due date"
          />
          <Button
            title={editingIndex !== null ? 'Update Milestone' : 'Save Milestone'}
            onPress={handleSaveMilestone}
            loading={saving}
          />
        </KeyboardModalSheet>
      </Modal>

      <StatusPopup
        visible={popup.visible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        confirmLabel={popup.confirmLabel}
        cancelLabel={popup.cancelLabel}
        onConfirm={popup.onConfirm}
        onClose={closePopup}
      />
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
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  mCard: { padding: 14, gap: 8 },
  mRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  dueRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 14, paddingTop: 4 },
  iconLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tlRow: { flexDirection: 'row', gap: 10 },
  tlRail: { width: 16, alignItems: 'center', paddingTop: 14 },
  tlDot: { width: 12, height: 12, borderRadius: 6 },
  tlLine: { width: 2, flex: 1, marginTop: 4, minHeight: 24 },
  tlCard: { flex: 1, marginBottom: 10, padding: 13 },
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
