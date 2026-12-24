import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Archive,
  Award,
  Check,
  Edit3,
  ExternalLink,
  FilePlus,
  Flag,
  FolderGit2,
  Globe,
  Star,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InputField,
  LoadingState,
  ProgressBar,
  SelectPickerField,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { hasPermission } from '../../config/roles';
import { projectService } from '../../services/projectService';
import { Project, User } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDate, timeAgo } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'ProjectDetails'>;
type DetailTab = 'overview' | 'team' | 'files' | 'reviews' | 'activity';

const STATUS_OPTIONS = [
  { label: 'Planning', value: 'planning' },
  { label: 'Assigned', value: 'assigned' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Under Review', value: 'under_review' },
  { label: 'Completed', value: 'completed' },
  { label: 'On Hold', value: 'on_hold' },
];

export const ProjectDetailsScreen: React.FC<Props> = ({ route, navigation }) => {
  const { id } = route.params || {};
  const { user } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>('overview');

  // Modals
  const [progressModal, setProgressModal] = useState(false);
  const [progressVal, setProgressVal] = useState('0');
  const [statusVal, setStatusVal] = useState('in_progress');
  const [progressNote, setProgressNote] = useState('');

  const [fileModal, setFileModal] = useState(false);
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileType, setFileType] = useState('PDF');

  const [reviewModal, setReviewModal] = useState(false);
  const [rating, setRating] = useState('5');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMilestone, setReviewMilestone] = useState('');

  const [guideModal, setGuideModal] = useState(false);
  const [facultyList, setFacultyList] = useState<User[]>([]);
  const [selectedGuideId, setSelectedGuideId] = useState('');

  const [studentsModal, setStudentsModal] = useState(false);
  const [studentsList, setStudentsList] = useState<User[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);

  const canEdit = hasPermission(user?.role, 'edit_project');
  const canDelete = hasPermission(user?.role, 'delete_project');
  const canArchive = hasPermission(user?.role, 'archive_project');
  const canAssignGuide = hasPermission(user?.role, 'assign_guide');
  const canAssignStudents = hasPermission(user?.role, 'assign_students');
  const canUpdateProgress = hasPermission(user?.role, 'update_project_progress');
  const canReview = hasPermission(user?.role, 'review_project');
  const canRemoveFile = hasPermission(user?.role, 'remove_project_file');

  const loadProject = useCallback(
    async (isRefresh = false) => {
      if (!id) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const data = await projectService.getProjectById(id);
        setProject(data);
        setProgressVal(String(data.progress ?? 0));
        setStatusVal(data.status || 'assigned');
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load project details.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    loadProject(false);
  }, [loadProject]);

  const projectId = project?._id || project?.id || id;

  const handleSaveProgress = async () => {
    const numeric = Number(progressVal);
    if (Number.isNaN(numeric) || numeric < 0 || numeric > 100) {
      Alert.alert('Invalid Progress', 'Progress must be between 0 and 100.');
      return;
    }
    setSubmitting(true);
    try {
      await projectService.updateProgress(projectId, {
        progress: numeric,
        status: statusVal,
        note: progressNote.trim() || undefined,
      });
      setProgressModal(false);
      setProgressNote('');
      await loadProject(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddFile = async () => {
    if (!fileName.trim() || !fileUrl.trim()) {
      Alert.alert('Missing Details', 'Please provide both file name and URL.');
      return;
    }
    setSubmitting(true);
    try {
      await projectService.addProjectFile(projectId, {
        name: fileName.trim(),
        url: fileUrl.trim(),
        fileType: fileType.trim() || 'Link',
      });
      setFileModal(false);
      setFileName('');
      setFileUrl('');
      await loadProject(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveFile = (fileId: string) => {
    Alert.alert('Remove File', 'Remove this attachment from the project?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await projectService.removeProjectFile(projectId, fileId);
            await loadProject(true);
          } catch (err) {
            Alert.alert('Error', getErrorMessage(err));
          }
        },
      },
    ]);
  };

  const handleAddReview = async () => {
    const r = Number(rating);
    if (Number.isNaN(r) || r < 1 || r > 5 || !reviewComment.trim()) {
      Alert.alert('Invalid Review', 'Enter a rating (1-5) and evaluation comment.');
      return;
    }
    setSubmitting(true);
    try {
      await projectService.addProjectReview(projectId, {
        rating: r,
        comment: reviewComment.trim(),
        milestone: reviewMilestone.trim() || undefined,
      });
      setReviewModal(false);
      setReviewComment('');
      setReviewMilestone('');
      await loadProject(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openGuideModal = async () => {
    try {
      const list = await projectService.getActiveFaculty('');
      setFacultyList(list);
      const currentGuide =
        project?.guide && typeof project.guide === 'object'
          ? project.guide._id || project.guide.id || ''
          : (project?.guide as string) || '';
      setSelectedGuideId(currentGuide);
      setGuideModal(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    }
  };

  const handleAssignGuide = async () => {
    setSubmitting(true);
    try {
      await projectService.assignGuide(projectId, selectedGuideId || null);
      setGuideModal(false);
      await loadProject(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openStudentsModal = async () => {
    try {
      const list = await projectService.getActiveStudents('');
      setStudentsList(list);
      const existing = Array.isArray(project?.members)
        ? project!.members.map((m) => (typeof m === 'object' ? m._id || m.id || '' : m)).filter(Boolean)
        : [];
      setSelectedStudentIds(existing);
      setStudentsModal(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    }
  };

  const handleAssignStudents = async () => {
    setSubmitting(true);
    try {
      await projectService.assignStudents(projectId, selectedStudentIds);
      setStudentsModal(false);
      await loadProject(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveToggle = () => {
    const isArch = Boolean(project?.isArchived);
    Alert.alert(
      isArch ? 'Restore Project' : 'Archive Project',
      isArch ? 'Restore this project to active catalog?' : 'Move this project to archives?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isArch ? 'Restore' : 'Archive',
          onPress: async () => {
            try {
              if (isArch) await projectService.restoreProject(projectId);
              else await projectService.archiveProject(projectId);
              await loadProject(true);
            } catch (err) {
              Alert.alert('Error', getErrorMessage(err));
            }
          },
        },
      ]
    );
  };

  const handleDeleteProject = () => {
    Alert.alert(
      'Delete Project',
      'This will permanently delete this project. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await projectService.deleteProject(projectId);
              navigation.goBack();
            } catch (err) {
              Alert.alert('Error', getErrorMessage(err));
            }
          },
        },
      ]
    );
  };

  const guideObj = project?.guide && typeof project.guide === 'object' ? project.guide : null;
  const membersList = Array.isArray(project?.members) ? project.members : [];
  const filesList = Array.isArray(project?.files) ? project.files : [];
  const reviewsList = Array.isArray(project?.reviews) ? project.reviews : [];
  const activityList = Array.isArray(project?.activityTimeline) ? project.activityTimeline : [];

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Project Details"
        subtitle={project?.code}
        showBack
        rightAction={
          canEdit && project ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('ProjectForm', { id: projectId })}
              style={[styles.iconBtn, { backgroundColor: colors.surface }]}
              accessibilityLabel="Edit project"
            >
              <Edit3 size={18} color={colors.text} />
            </TouchableOpacity>
          ) : null
        }
      />

      {loading && !project ? (
        <LoadingState message="Loading project details..." />
      ) : error && !project ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => loadProject(false)} />
        </View>
      ) : project ? (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => loadProject(true)}
        >
          {/* Hero Summary */}
          <Card style={styles.heroCard}>
            <View style={styles.badgeRow}>
              <Badge label={project.code} tone="primary" />
              <Badge label={project.department} tone="neutral" />
              <Badge label={project.projectType} tone="purple" />
              <StatusBadge status={project.status} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>{project.title}</Text>

            <View style={styles.progressSection}>
              <View style={styles.progressRow}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
                  Overall Progress
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '900', color: colors.primary }}>
                  {project.progress ?? 0}%
                </Text>
              </View>
              <ProgressBar value={project.progress ?? 0} height={10} />
            </View>

            <View style={styles.actionRow}>
              {canUpdateProgress && (
                <Button
                  title="Update Progress"
                  onPress={() => setProgressModal(true)}
                  variant="secondary"
                  icon={<TrendingUp size={15} color={colors.text} />}
                  style={{ flex: 1, paddingVertical: 10 }}
                />
              )}
              <Button
                title="Milestones"
                onPress={() => navigation.navigate('Timelines', { projectId })}
                variant="outline"
                icon={<Flag size={15} color={colors.primary} />}
                style={{ flex: 1, paddingVertical: 10 }}
              />
            </View>
          </Card>

          {/* Sub-tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsRow}
          >
            {(
              [
                { key: 'overview', label: 'Overview' },
                { key: 'team', label: `Team (${membersList.length})` },
                { key: 'files', label: `Files (${filesList.length})` },
                { key: 'reviews', label: `Reviews (${reviewsList.length})` },
                { key: 'activity', label: 'Activity' },
              ] as Array<{ key: DetailTab; label: string }>
            ).map((t) => {
              const active = tab === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => setTab(t.key)}
                  style={[
                    styles.tabPill,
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
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <View style={styles.tabContent}>
              <Card>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Description</Text>
                <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                  {project.description || 'No project description provided.'}
                </Text>

                {project.objectives ? (
                  <>
                    <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 14 }]}>
                      Objectives
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                      {project.objectives}
                    </Text>
                  </>
                ) : null}

                {project.outcomes ? (
                  <>
                    <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 14 }]}>
                      Expected Outcomes
                    </Text>
                    <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                      {project.outcomes}
                    </Text>
                  </>
                ) : null}

                <View style={styles.metaGrid}>
                  <View style={styles.metaCell}>
                    <Text style={[styles.metaKey, { color: colors.textMuted }]}>Category</Text>
                    <Text style={[styles.metaVal, { color: colors.text }]}>{project.category}</Text>
                  </View>
                  <View style={styles.metaCell}>
                    <Text style={[styles.metaKey, { color: colors.textMuted }]}>Academic Term</Text>
                    <Text style={[styles.metaVal, { color: colors.text }]}>
                      {project.semester || 'N/A'} • {project.academicYear || 'N/A'}
                    </Text>
                  </View>
                  <View style={styles.metaCell}>
                    <Text style={[styles.metaKey, { color: colors.textMuted }]}>Start Date</Text>
                    <Text style={[styles.metaVal, { color: colors.text }]}>
                      {formatDate(project.startDate)}
                    </Text>
                  </View>
                  <View style={styles.metaCell}>
                    <Text style={[styles.metaKey, { color: colors.textMuted }]}>Target Date</Text>
                    <Text style={[styles.metaVal, { color: colors.text }]}>
                      {formatDate(project.expectedCompletionDate)}
                    </Text>
                  </View>
                </View>

                {Array.isArray(project.technologies) && project.technologies.length > 0 && (
                  <View style={styles.techWrap}>
                    {project.technologies.map((tech, idx) => (
                      <Badge key={`${tech}-${idx}`} label={tech} tone="info" />
                    ))}
                  </View>
                )}
              </Card>

              {(project.githubUrl || project.demoUrl) && (
                <Card style={{ gap: 10 }}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Project Links</Text>
                  {project.githubUrl ? (
                    <Button
                      title="Open GitHub Repository"
                      variant="outline"
                      onPress={() => Linking.openURL(project.githubUrl!)}
                      icon={<FolderGit2 size={16} color={colors.primary} />}
                    />
                  ) : null}
                  {project.demoUrl ? (
                    <Button
                      title="Open Live Demo"
                      variant="outline"
                      onPress={() => Linking.openURL(project.demoUrl!)}
                      icon={<Globe size={16} color={colors.primary} />}
                    />
                  ) : null}
                </Card>
              )}

              {(canArchive || canDelete) && (
                <Card style={{ gap: 10 }}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Admin Controls</Text>
                  <View style={styles.actionRow}>
                    {canArchive && (
                      <Button
                        title={project.isArchived ? 'Restore' : 'Archive'}
                        variant="secondary"
                        onPress={handleArchiveToggle}
                        icon={<Archive size={15} color={colors.text} />}
                        style={{ flex: 1 }}
                      />
                    )}
                    {canDelete && (
                      <Button
                        title="Delete"
                        variant="danger"
                        onPress={handleDeleteProject}
                        icon={<Trash2 size={15} color="#ffffff" />}
                        style={{ flex: 1 }}
                      />
                    )}
                  </View>
                </Card>
              )}
            </View>
          )}

          {/* TEAM TAB */}
          {tab === 'team' && (
            <View style={styles.tabContent}>
              <Card>
                <View style={styles.rowBetween}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Faculty Guide</Text>
                  {canAssignGuide && (
                    <TouchableOpacity onPress={openGuideModal}>
                      <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>
                        {guideObj ? 'Change Guide' : 'Assign Guide'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
                {guideObj ? (
                  <View style={styles.personRow}>
                    <Avatar name={guideObj.name} uri={guideObj.avatar} size={42} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.personName, { color: colors.text }]}>
                        {guideObj.name}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        {guideObj.email}
                      </Text>
                    </View>
                    <UserCheck size={18} color={colors.success} />
                  </View>
                ) : (
                  <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 8 }}>
                    No faculty guide assigned yet.
                  </Text>
                )}
              </Card>

              <Card>
                <View style={styles.rowBetween}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Student Team ({membersList.length})
                  </Text>
                  {canAssignStudents && (
                    <TouchableOpacity onPress={openStudentsModal}>
                      <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>
                        Manage Team
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
                {membersList.length === 0 ? (
                  <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 8 }}>
                    No students assigned to this project.
                  </Text>
                ) : (
                  <View style={{ gap: 12, marginTop: 10 }}>
                    {membersList.map((m, idx) => {
                      const member = typeof m === 'object' ? m : null;
                      return (
                        <View key={member?._id || `${idx}`} style={styles.personRow}>
                          <Avatar name={member?.name || 'Student'} uri={member?.avatar} size={40} />
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.personName, { color: colors.text }]}>
                              {member?.name || String(m)}
                            </Text>
                            <Text style={{ fontSize: 12, color: colors.textMuted }}>
                              {member?.enrollmentNumber ? `${member.enrollmentNumber} • ` : ''}
                              {member?.email || ''}
                            </Text>
                          </View>
                          <Users size={16} color={colors.textMuted} />
                        </View>
                      );
                    })}
                  </View>
                )}
              </Card>
            </View>
          )}

          {/* FILES TAB */}
          {tab === 'files' && (
            <View style={styles.tabContent}>
              <Button
                title="Attach Document or Link"
                onPress={() => setFileModal(true)}
                icon={<FilePlus size={16} color="#ffffff" />}
              />
              {filesList.length === 0 ? (
                <EmptyState
                  title="No files attached"
                  message="Attach GitHub links, Google Drive PDFs, or project deliverables here."
                />
              ) : (
                filesList.map((f, idx) => (
                  <Card key={f._id || `${idx}`} style={styles.fileCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.personName, { color: colors.text }]}>{f.name}</Text>
                      <Text style={{ fontSize: 12, color: colors.textMuted }} numberOfLines={1}>
                        {f.fileType || 'File'} • {f.url}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => Linking.openURL(f.url)}
                      style={[styles.smallBtn, { backgroundColor: colors.primarySoft }]}
                    >
                      <ExternalLink size={16} color={colors.primary} />
                    </TouchableOpacity>
                    {canRemoveFile && f._id ? (
                      <TouchableOpacity
                        onPress={() => handleRemoveFile(f._id!)}
                        style={[styles.smallBtn, { backgroundColor: colors.errorSoft }]}
                      >
                        <Trash2 size={16} color={colors.error} />
                      </TouchableOpacity>
                    ) : null}
                  </Card>
                ))
              )}
            </View>
          )}

          {/* REVIEWS TAB */}
          {tab === 'reviews' && (
            <View style={styles.tabContent}>
              {canReview && (
                <Button
                  title="Add Evaluation Review"
                  onPress={() => setReviewModal(true)}
                  icon={<Award size={16} color="#ffffff" />}
                />
              )}
              {reviewsList.length === 0 ? (
                <EmptyState
                  title="No evaluations yet"
                  message="Faculty guide reviews and ratings will appear here."
                />
              ) : (
                reviewsList.map((rev, idx) => {
                  const reviewer =
                    rev.reviewer && typeof rev.reviewer === 'object' ? rev.reviewer.name : 'Faculty';
                  return (
                    <Card key={rev._id || `${idx}`} style={{ gap: 6 }}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.personName, { color: colors.text }]}>{reviewer}</Text>
                        <View style={styles.ratingPill}>
                          <Star size={14} color={colors.warning} fill={colors.warning} />
                          <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>
                            {rev.rating}/5
                          </Text>
                        </View>
                      </View>
                      {rev.milestone ? <Badge label={rev.milestone} tone="info" /> : null}
                      <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                        {rev.comment}
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.textMuted }}>
                        {formatDate(rev.date)}
                      </Text>
                    </Card>
                  );
                })
              )}
            </View>
          )}

          {/* ACTIVITY TAB */}
          {tab === 'activity' && (
            <View style={styles.tabContent}>
              {activityList.length === 0 ? (
                <EmptyState
                  title="No activity recorded"
                  message="Project updates and team allocations are logged here."
                />
              ) : (
                activityList.map((act, idx) => (
                  <Card key={act._id || `${idx}`} style={{ gap: 4 }}>
                    <Text style={[styles.personName, { color: colors.text }]}>{act.action}</Text>
                    {act.details ? (
                      <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                        {act.details}
                      </Text>
                    ) : null}
                    <Text style={{ fontSize: 11, color: colors.textMuted }}>
                      {timeAgo(act.timestamp)}
                    </Text>
                  </Card>
                ))
              )}
            </View>
          )}
        </ScreenContainer>
      ) : null}

      {/* Progress Modal */}
      <Modal visible={progressModal} transparent animationType="slide" onRequestClose={() => setProgressModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setProgressModal(false)}>
          <Pressable style={[styles.modalBody, { backgroundColor: colors.card, paddingBottom: Math.max(24, safe.bottom + 14) }]} onPress={() => {}}>
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Update Progress</Text>
              <TouchableOpacity onPress={() => setProgressModal(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField
              label="Progress Percentage (0-100)"
              value={progressVal}
              onChangeText={setProgressVal}
              keyboardType="number-pad"
            />
            <SelectPickerField
              label="Status"
              value={statusVal}
              onSelect={setStatusVal}
              options={STATUS_OPTIONS}
            />
            <InputField
              label="Progress Note"
              value={progressNote}
              onChangeText={setProgressNote}
              placeholder="Optional summary of milestone completed"
            />
            <Button title="Save Progress" onPress={handleSaveProgress} loading={submitting} />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Attach File Modal */}
      <Modal visible={fileModal} transparent animationType="slide" onRequestClose={() => setFileModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setFileModal(false)}>
          <Pressable style={[styles.modalBody, { backgroundColor: colors.card, paddingBottom: Math.max(24, safe.bottom + 14) }]} onPress={() => {}}>
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Attach Project File / Link</Text>
              <TouchableOpacity onPress={() => setFileModal(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField
              label="Document Name"
              required
              value={fileName}
              onChangeText={setFileName}
              placeholder="e.g. SRS Document v1"
            />
            <InputField
              label="Document / Repo URL"
              required
              value={fileUrl}
              onChangeText={setFileUrl}
              placeholder="https://drive.google.com/..."
              autoCapitalize="none"
            />
            <InputField
              label="File Type"
              value={fileType}
              onChangeText={setFileType}
              placeholder="PDF / DOCX / GitHub"
            />
            <Button title="Attach File" onPress={handleAddFile} loading={submitting} />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Review Modal */}
      <Modal visible={reviewModal} transparent animationType="slide" onRequestClose={() => setReviewModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setReviewModal(false)}>
          <Pressable style={[styles.modalBody, { backgroundColor: colors.card, paddingBottom: Math.max(24, safe.bottom + 14) }]} onPress={() => {}}>
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add Evaluation Review</Text>
              <TouchableOpacity onPress={() => setReviewModal(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <SelectPickerField
              label="Rating"
              value={rating}
              onSelect={setRating}
              options={[5, 4, 3, 2, 1].map((n) => ({ label: `${n} / 5 Stars`, value: String(n) }))}
            />
            <InputField
              label="Milestone (optional)"
              value={reviewMilestone}
              onChangeText={setReviewMilestone}
              placeholder="e.g. Mid-Semester Review"
            />
            <InputField
              label="Evaluation Comment"
              required
              value={reviewComment}
              onChangeText={setReviewComment}
              placeholder="Provide constructive feedback..."
              multiline
              style={{ minHeight: 80, textAlignVertical: 'top' }}
            />
            <Button title="Submit Review" onPress={handleAddReview} loading={submitting} />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Assign Guide Modal */}
      <Modal visible={guideModal} transparent animationType="slide" onRequestClose={() => setGuideModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setGuideModal(false)}>
          <Pressable style={[styles.modalBody, { backgroundColor: colors.card, paddingBottom: Math.max(24, safe.bottom + 14) }]} onPress={() => {}}>
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Assign Faculty Guide</Text>
              <TouchableOpacity onPress={() => setGuideModal(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <SelectPickerField
              label="Select Faculty Mentor"
              value={selectedGuideId}
              onSelect={setSelectedGuideId}
              options={facultyList.map((f) => ({
                label: f.name,
                value: f._id || f.id || '',
                subtitle: `${f.department || ''} • ${f.email}`,
              }))}
            />
            <Button title="Save Guide Assignment" onPress={handleAssignGuide} loading={submitting} />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Assign Students Modal */}
      <Modal visible={studentsModal} transparent animationType="slide" onRequestClose={() => setStudentsModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setStudentsModal(false)}>
          <Pressable style={[styles.modalBody, { backgroundColor: colors.card, maxHeight: '82%', paddingBottom: Math.max(24, safe.bottom + 14) }]} onPress={() => {}}>
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Assign Student Team ({selectedStudentIds.length} selected)
              </Text>
              <TouchableOpacity onPress={() => setStudentsModal(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 340, marginVertical: 10 }}>
              {studentsList.map((s) => {
                const sid = s._id || s.id || '';
                const checked = selectedStudentIds.includes(sid);
                return (
                  <TouchableOpacity
                    key={sid}
                    onPress={() =>
                      setSelectedStudentIds((prev) =>
                        checked ? prev.filter((x) => x !== sid) : [...prev, sid]
                      )
                    }
                    style={[
                      styles.checkRow,
                      {
                        borderBottomColor: colors.divider,
                        backgroundColor: checked ? colors.primarySoft : 'transparent',
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                        {s.name}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                        {s.enrollmentNumber || s.email}
                      </Text>
                    </View>
                    {checked && <Check size={18} color={colors.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <Button title="Save Team Members" onPress={handleAssignStudents} loading={submitting} />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: { gap: 12, marginBottom: 14 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  title: { fontSize: 20, fontWeight: '900', lineHeight: 26 },
  progressSection: { gap: 6 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  tabsRow: { gap: 8, paddingBottom: 12 },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabContent: { gap: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginBottom: 6 },
  bodyText: { fontSize: 14, lineHeight: 20 },
  metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  metaCell: { width: '47%' },
  metaKey: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  metaVal: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  techWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  personName: { fontSize: 14, fontWeight: '700' },
  fileCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  smallBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  ratingPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.55)', justifyContent: 'flex-end' },
  modalBody: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 10 },
  dragHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
