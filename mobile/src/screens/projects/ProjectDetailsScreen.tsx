import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import * as DocumentPicker from 'expo-document-picker';
import {
  Archive,
  Award,
  Check,
  Edit3,
  ExternalLink,
  FilePlus,
  FileText,
  Flag,
  FolderGit2,
  Globe,
  Link2,
  Star,
  Trash2,
  TrendingUp,
  UploadCloud,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { KeyboardModalSheet } from '../../components/KeyboardModalBackdrop';
import { AppHeader } from '../../components/AppHeader';
import { RangeSlider } from '../../components/RangeSlider';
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
  SearchBar,
  SelectPickerField,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { hasPermission } from '../../config/roles';
import { projectService } from '../../services/projectService';
import { Project, User } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import {
  formatDate,
  resolveMediaUrl,
  timeAgo,
  VALIDATION_REGEX,
} from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'ProjectDetails'>;
type DetailTab = 'overview' | 'team' | 'files' | 'reviews' | 'activity';

const FILE_TYPE_OPTIONS = [
  'PDF',
  'DOCX',
  'PPTX',
  'XLSX',
  'TXT',
  'ZIP',
  'Image',
  'Video',
  'GitHub',
  'Drive / Link',
  'Other',
].map((t) => ({ label: t, value: t }));

function inferFileType(name: string, mime?: string): string {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'pdf') return 'PDF';
  if (['doc', 'docx'].includes(ext)) return 'DOCX';
  if (['ppt', 'pptx'].includes(ext)) return 'PPTX';
  if (['xls', 'xlsx'].includes(ext)) return 'XLSX';
  if (ext === 'txt') return 'TXT';
  if (['zip', 'rar', '7z'].includes(ext)) return 'ZIP';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext) || (mime || '').startsWith('image/')) return 'Image';
  if (['mp4', 'webm', 'mov'].includes(ext) || (mime || '').startsWith('video/')) return 'Video';
  return 'Other';
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${bytes} B`;
}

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
  const [progressNum, setProgressNum] = useState(0);
  const [statusVal, setStatusVal] = useState('in_progress');
  const [progressNote, setProgressNote] = useState('');

  const [fileModal, setFileModal] = useState(false);
  const [fileMode, setFileMode] = useState<'upload' | 'link'>('upload');
  const [pickedFile, setPickedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileType, setFileType] = useState('PDF');
  const [fileErrors, setFileErrors] = useState<Record<string, string>>({});

  const [reviewModal, setReviewModal] = useState(false);
  const [rating, setRating] = useState('5');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMilestone, setReviewMilestone] = useState('');

  const [guideModal, setGuideModal] = useState(false);
  const [facultyList, setFacultyList] = useState<User[]>([]);
  const [selectedGuideId, setSelectedGuideId] = useState('');

  const [studentsModal, setStudentsModal] = useState(false);
  const [studentsList, setStudentsList] = useState<User[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);

  const canEdit = hasPermission(user?.role, 'edit_project');
  const canDelete = hasPermission(user?.role, 'delete_project');
  const canArchive = hasPermission(user?.role, 'archive_project');
  const canAssignGuide = hasPermission(user?.role, 'assign_guide');
  const canAssignStudents = hasPermission(user?.role, 'assign_students');
  const canUpdateProgress = hasPermission(user?.role, 'update_project_progress');
  const canReview = hasPermission(user?.role, 'review_project');
  const canAttachFile = hasPermission(user?.role, 'attach_project_file');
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
        setProgressNum(Math.min(100, Math.max(0, Number(data.progress ?? 0))));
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
    const numeric = Math.min(100, Math.max(0, Math.round(progressNum)));
    setSubmitting(true);
    try {
      await projectService.updateProgress(projectId, {
        progress: numeric,
        status: numeric === 100 ? 'completed' : statusVal,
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

  const closeFileModal = () => {
    setFileModal(false);
    setPickedFile(null);
    setFileName('');
    setFileUrl('');
    setFileType('PDF');
    setFileErrors({});
    setFileMode('upload');
  };

  const handlePickProjectFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.size && asset.size > 50 * 1024 * 1024) {
          setFileErrors((prev) => ({ ...prev, file: 'Maximum allowed file size is 50 MB.' }));
          return;
        }
        setPickedFile(asset);
        setFileType(inferFileType(asset.name, asset.mimeType));
        if (!fileName.trim()) {
          setFileName(asset.name.replace(/\.[^/.]+$/, ''));
        }
        setFileErrors((prev) => {
          const next = { ...prev };
          delete next.file;
          delete next.name;
          return next;
        });
      }
    } catch (err) {
      Alert.alert('Picker Error', getErrorMessage(err));
    }
  };

  const handleAddFile = async () => {
    const errs: Record<string, string> = {};
    if (!fileName.trim()) errs.name = 'Document name is required.';
    if (!fileType.trim()) errs.fileType = 'Please select a file type.';

    if (fileMode === 'upload') {
      if (!pickedFile) errs.file = 'Please choose a file from your device.';
    } else {
      const cleanUrl = fileUrl.trim();
      if (!cleanUrl) errs.url = 'Document or repository URL is required.';
      else if (!VALIDATION_REGEX.URL.test(cleanUrl)) {
        errs.url = 'Enter a valid URL starting with http:// or https://';
      }
    }

    setFileErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      if (fileMode === 'upload' && pickedFile) {
        const formData = new FormData();
        formData.append('name', fileName.trim());
        formData.append('fileType', fileType.trim());
        formData.append('file', {
          uri: pickedFile.uri,
          name: pickedFile.name,
          type: pickedFile.mimeType || 'application/octet-stream',
        } as any);
        await projectService.addProjectFile(projectId, formData);
      } else {
        await projectService.addProjectFile(projectId, {
          name: fileName.trim(),
          url: fileUrl.trim(),
          fileType: fileType.trim() || 'Drive / Link',
        });
      }
      closeFileModal();
      await loadProject(true);
    } catch (err) {
      Alert.alert('Upload Failed', getErrorMessage(err));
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
      setStudentSearch('');
      const existing = Array.isArray(project?.members)
        ? project!.members.map((m) => (typeof m === 'object' ? m._id || m.id || '' : m)).filter(Boolean)
        : [];
      setSelectedStudentIds(existing);
      setStudentsModal(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    }
  };

  const filteredStudentsList = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return studentsList;
    return studentsList.filter(
      (s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.enrollmentNumber || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.department || '').toLowerCase().includes(q)
    );
  }, [studentsList, studentSearch]);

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
              {canAttachFile && (
                <Button
                  title="Attach Document or Link"
                  onPress={() => setFileModal(true)}
                  icon={<FilePlus size={16} color="#ffffff" />}
                />
              )}
              {filesList.length === 0 ? (
                <EmptyState
                  title="No files attached"
                  message={
                    canAttachFile
                      ? 'Attach GitHub links, Google Drive PDFs, or project deliverables here.'
                      : 'Files uploaded by your faculty guide or admin will appear here.'
                  }
                />
              ) : (
                filesList.map((f, idx) => {
                  const openUrl = resolveMediaUrl(f.url) || f.url;
                  return (
                    <Card key={f._id || `${idx}`} style={styles.fileCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.personName, { color: colors.text }]}>{f.name}</Text>
                        <Text style={{ fontSize: 12, color: colors.textMuted }} numberOfLines={1}>
                          {f.fileType || 'File'}
                          {f.size && f.size !== 'N/A' ? ` • ${f.size}` : ''}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => Linking.openURL(openUrl)}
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
                  );
                })
              )}
            </View>
          )}

          {/* REVIEWS TAB */}
          {tab === 'reviews' && (
            <View style={styles.tabContent}>
              {canReview && (
                <Button
                  title={user?.role === 'student' ? 'Add Review' : 'Add Evaluation Review'}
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

      {/* Progress Modal with Range Slider */}
      <Modal visible={progressModal} transparent animationType="slide" onRequestClose={() => setProgressModal(false)}>
        <KeyboardModalSheet onClose={() => setProgressModal(false)}>
              <View style={styles.rowBetween}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Update Progress</Text>
                <TouchableOpacity onPress={() => setProgressModal(false)}>
                  <X size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <RangeSlider
                value={progressNum}
                onChange={(val) => {
                  setProgressNum(val);
                  if (val === 100) setStatusVal('completed');
                  else if (val > 0 && statusVal === 'completed') setStatusVal('in_progress');
                }}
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
                multiline
                style={{ minHeight: 62, textAlignVertical: 'top' }}
              />
              <Button title="Save Progress" onPress={handleSaveProgress} loading={submitting} />
        </KeyboardModalSheet>
      </Modal>

      {/* Attach Project File / Link Modal */}
      <Modal visible={fileModal} transparent animationType="slide" onRequestClose={closeFileModal}>
        <KeyboardModalSheet onClose={closeFileModal}>
              <View style={styles.rowBetween}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Attach Project File / Link</Text>
                <TouchableOpacity onPress={closeFileModal}>
                  <X size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={[styles.modeSwitch, { backgroundColor: colors.surface }]}>
                <TouchableOpacity
                  onPress={() => {
                    setFileMode('upload');
                    setFileErrors({});
                  }}
                  style={[
                    styles.modePill,
                    fileMode === 'upload' && { backgroundColor: colors.card, borderColor: colors.primary },
                  ]}
                >
                  <UploadCloud size={15} color={fileMode === 'upload' ? colors.primary : colors.textMuted} />
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: fileMode === 'upload' ? '800' : '600',
                      color: fileMode === 'upload' ? colors.primary : colors.textSecondary,
                    }}
                  >
                    Upload File
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setFileMode('link');
                    setFileErrors({});
                  }}
                  style={[
                    styles.modePill,
                    fileMode === 'link' && { backgroundColor: colors.card, borderColor: colors.primary },
                  ]}
                >
                  <Link2 size={15} color={fileMode === 'link' ? colors.primary : colors.textMuted} />
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: fileMode === 'link' ? '800' : '600',
                      color: fileMode === 'link' ? colors.primary : colors.textSecondary,
                    }}
                  >
                    External Link
                  </Text>
                </TouchableOpacity>
              </View>

              {fileMode === 'upload' ? (
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handlePickProjectFile}
                    style={[
                      styles.pickerBox,
                      {
                        borderColor: fileErrors.file ? colors.error : pickedFile ? colors.primary : colors.border,
                        backgroundColor: pickedFile ? colors.primarySoft : colors.surface,
                      },
                    ]}
                  >
                    {pickedFile ? (
                      <>
                        <FileText size={22} color={colors.primary} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                            {pickedFile.name}
                          </Text>
                          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
                            {formatBytes(pickedFile.size) || 'Selected'} • Tap to change
                          </Text>
                        </View>
                      </>
                    ) : (
                      <>
                        <UploadCloud size={22} color={colors.primary} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.text }}>
                            Choose file from device
                          </Text>
                          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
                            PDF, DOCX, PPTX, XLSX, ZIP, Images, MP4 (max 50 MB)
                          </Text>
                        </View>
                      </>
                    )}
                  </TouchableOpacity>
                  {fileErrors.file ? (
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.error, marginTop: 4 }}>
                      {fileErrors.file}
                    </Text>
                  ) : null}
                </View>
              ) : (
                <InputField
                  label="Document / Repo URL"
                  required
                  value={fileUrl}
                  onChangeText={(v) => {
                    setFileUrl(v);
                    setFileErrors((p) => { const n = { ...p }; delete n.url; return n; });
                  }}
                  error={fileErrors.url}
                  placeholder="https://drive.google.com/..."
                  autoCapitalize="none"
                  keyboardType="url"
                />
              )}

              <InputField
                label="Document Name"
                required
                value={fileName}
                onChangeText={(v) => {
                  setFileName(v);
                  setFileErrors((p) => { const n = { ...p }; delete n.name; return n; });
                }}
                error={fileErrors.name}
                placeholder="e.g. SRS Document v1"
              />
              <SelectPickerField
                label="File Type"
                required
                value={fileType}
                onSelect={(v) => {
                  setFileType(v);
                  setFileErrors((p) => { const n = { ...p }; delete n.fileType; return n; });
                }}
                error={fileErrors.fileType}
                options={FILE_TYPE_OPTIONS}
              />
              <Button
                title={fileMode === 'upload' ? 'Upload & Attach' : 'Attach Link'}
                onPress={handleAddFile}
                loading={submitting}
              />
        </KeyboardModalSheet>
      </Modal>

      {/* Review Modal */}
      <Modal visible={reviewModal} transparent animationType="slide" onRequestClose={() => setReviewModal(false)}>
        <KeyboardModalSheet onClose={() => setReviewModal(false)}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {user?.role === 'student' ? 'Add Project Review' : 'Add Evaluation Review'}
              </Text>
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
        </KeyboardModalSheet>
      </Modal>

      {/* Assign Guide Modal */}
      <Modal visible={guideModal} transparent animationType="slide" onRequestClose={() => setGuideModal(false)}>
        <KeyboardModalSheet onClose={() => setGuideModal(false)}>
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
        </KeyboardModalSheet>
      </Modal>

      {/* Assign Students Modal with Search Bar (Name, Enrollment No., Dept) */}
      <Modal visible={studentsModal} transparent animationType="slide" onRequestClose={() => setStudentsModal(false)}>
        <KeyboardModalSheet onClose={() => setStudentsModal(false)} maxHeightPct={86}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Assign Student Team ({selectedStudentIds.length} selected)
              </Text>
              <TouchableOpacity onPress={() => setStudentsModal(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <View style={{ marginBottom: 8 }}>
              <SearchBar
                value={studentSearch}
                onChangeText={setStudentSearch}
                placeholder="Search by enrollment no., name, email..."
              />
            </View>
            <ScrollView style={{ maxHeight: 330, marginBottom: 10 }} keyboardShouldPersistTaps="handled">
              {filteredStudentsList.length === 0 ? (
                <EmptyState
                  title="No matching students"
                  message="Try searching with a different enrollment number or name."
                />
              ) : (
                filteredStudentsList.map((s) => {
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
                      <Avatar name={s.name} uri={s.avatar} size={36} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                          {s.name}
                        </Text>
                        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                          {s.enrollmentNumber ? `${s.enrollmentNumber} • ` : ''}
                          {s.department || s.email}
                        </Text>
                      </View>
                      {checked && <Check size={18} color={colors.primary} />}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
            <Button title="Save Team Members" onPress={handleAssignStudents} loading={submitting} />
        </KeyboardModalSheet>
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
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modeSwitch: {
    flexDirection: 'row',
    gap: 6,
    padding: 5,
    borderRadius: 13,
    marginBottom: 14,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  pickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
});
