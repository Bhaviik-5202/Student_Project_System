import React, { useCallback, useState } from 'react';
import { Linking, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  FileText,
  FolderKanban,
  MapPin,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { KeyboardModalSheet } from '../../components/KeyboardModalBackdrop';
import { AppHeader } from '../../components/AppHeader';
import { StatusPopup, StatusPopupType } from '../../components/StatusPopup';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ErrorState,
  InputField,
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

type Props = NativeStackScreenProps<any, 'MeetingDetails'>;

export const MeetingDetailsScreen: React.FC<Props> = ({ route, navigation }) => {
  const { id } = route.params || {};
  const { user } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [notesModal, setNotesModal] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [outcomesDraft, setOutcomesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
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

  const canEdit = hasPermission(user?.role, 'edit_meeting');
  const canDelete = hasPermission(user?.role, 'delete_meeting');

  const loadMeeting = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await meetingService.getMeetingById(id);
      setMeeting(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void loadMeeting();
    }, [loadMeeting])
  );

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await meetingService.updateMeeting(id, {
        notes: notesDraft.trim(),
        outcomes: outcomesDraft.trim(),
      });
      setNotesModal(false);
      await loadMeeting();
    } catch (err) {
      setPopup({ visible: true, type: 'error', title: 'Save Failed', message: getErrorMessage(err) });
    } finally {
      setSavingNotes(false);
    }
  };

  const handleCancelMeeting = () => {
    setPopup({
      visible: true,
      type: 'warning',
      title: 'Cancel Meeting?',
      message: 'Mark this scheduled meeting as cancelled?',
      cancelLabel: 'No',
      confirmLabel: 'Cancel Meeting',
      onConfirm: async () => {
        closePopup();
        try {
          await meetingService.updateMeeting(id, { status: 'cancelled' });
          await loadMeeting();
        } catch (err) {
          setPopup({ visible: true, type: 'error', title: 'Error', message: getErrorMessage(err) });
        }
      },
    });
  };

  const handleJoin = async () => {
    setJoining(true);
    try {
      const res = await meetingService.joinMeeting(id);
      if (res.success) {
        setPopup({ visible: true, type: 'success', title: 'Joined', message: 'Your attendance has been recorded.' });
        await loadMeeting();
      } else {
        setPopup({ visible: true, type: 'info', title: 'Notice', message: res.message || 'Could not join meeting.' });
      }
    } catch (err) {
      setPopup({ visible: true, type: 'error', title: 'Error', message: getErrorMessage(err) });
    } finally {
      setJoining(false);
    }
  };

  const handleDelete = () => {
    setPopup({
      visible: true,
      type: 'error',
      title: 'Delete Meeting?',
      message: 'Permanently delete this meeting record?',
      cancelLabel: 'Cancel',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        closePopup();
        try {
          await meetingService.deleteMeeting(id);
          navigation.goBack();
        } catch (err) {
          setPopup({ visible: true, type: 'error', title: 'Error', message: getErrorMessage(err) });
        }
      },
    });
  };

  const participants = Array.isArray(meeting?.participants) ? meeting!.participants : [];
  const organizer = meeting?.organizer && typeof meeting.organizer === 'object' ? meeting.organizer : null;
  const projectObj = meeting?.project && typeof meeting.project === 'object' ? meeting.project : null;
  const guideObj =
    projectObj?.guide && typeof projectObj.guide === 'object' ? projectObj.guide : organizer;
  const myId = user?._id || user?.id;
  const alreadyJoined = participants.some((p) => {
    const pid = typeof p === 'object' ? p?._id || p?.id : p;
    return Boolean(myId && pid && String(pid) === String(myId));
  });
  const isMeetLink = Boolean(meeting?.location && /^https?:\/\//i.test(meeting.location.trim()));

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Meeting Details"
        subtitle={meeting?.type ? `${String(meeting.type).replace(/_/g, ' ')}` : undefined}
        rightAction={
          canEdit && meeting ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('MeetingForm', { id })}
              style={[styles.iconBtn, { backgroundColor: colors.surface }]}
              accessibilityLabel="Edit meeting"
            >
              <Edit3 size={18} color={colors.text} />
            </TouchableOpacity>
          ) : null
        }
      />

      {loading && !meeting ? (
        <LoadingState message="Loading meeting details..." />
      ) : error && !meeting ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={loadMeeting} />
        </View>
      ) : meeting ? (
        <ScreenContainer edges={['left', 'right', 'bottom']} contentStyle={{ paddingBottom: Math.max(28, safe.bottom + 16) }}>
          {/* Hero Summary */}
          <Card style={{ gap: 12, marginBottom: 14 }}>
            <View style={styles.rowBetween}>
              <Badge label={String(meeting.type || 'meeting').replace(/_/g, ' ')} tone="info" />
              <StatusBadge status={meeting.status} />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '900', color: colors.text }}>
              {meeting.title}
            </Text>
            <Text style={{ fontSize: 13.5, color: colors.textSecondary, lineHeight: 20 }}>
              {meeting.description || 'No agenda description provided.'}
            </Text>

            <View style={[styles.scheduleGrid, { borderTopColor: colors.divider }]}>
              <View style={styles.metaRow}>
                <Calendar size={16} color={colors.primary} />
                <Text style={{ fontSize: 13.5, color: colors.text, fontWeight: '700' }}>
                  {formatDate(meeting.date)}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Clock size={16} color={colors.primary} />
                <Text style={{ fontSize: 13.5, color: colors.text, fontWeight: '700' }}>
                  {meeting.time || 'TBD'}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <MapPin size={16} color={colors.primary} />
                <Text style={{ fontSize: 13.5, color: colors.text, fontWeight: '600', flex: 1 }}>
                  {meeting.location || 'Online'}
                </Text>
              </View>
            </View>

            {isMeetLink && (
              <Button
                title="Open Online Meeting Link"
                variant="outline"
                onPress={() => Linking.openURL(meeting.location!.trim())}
                icon={<ExternalLink size={15} color={colors.primary} />}
              />
            )}

            <View style={styles.actions}>
              <Button
                title={alreadyJoined ? 'Attendance Confirmed' : 'Join / Confirm'}
                disabled={alreadyJoined || meeting.status === 'cancelled'}
                onPress={handleJoin}
                loading={joining}
                icon={<UserPlus size={16} color="#ffffff" />}
                style={{ flex: 1 }}
              />
              {canEdit && meeting.status !== 'cancelled' && meeting.status !== 'completed' && (
                <Button
                  title="Cancel"
                  variant="secondary"
                  onPress={handleCancelMeeting}
                  icon={<Ban size={15} color={colors.warning} />}
                />
              )}
              {canDelete && (
                <Button
                  title="Delete"
                  variant="danger"
                  onPress={handleDelete}
                  icon={<Trash2 size={16} color="#ffffff" />}
                />
              )}
            </View>
          </Card>

          {/* Related Project & Guide */}
          <Card style={{ marginBottom: 14, gap: 12 }}>
            {projectObj ? (
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ProjectDetails', {
                    id: projectObj._id || projectObj.id,
                    title: projectObj.title,
                  })
                }
                style={styles.rowBetween}
              >
                <View style={[styles.metaRow, { flex: 1 }]}>
                  <FolderKanban size={18} color={colors.purple} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textMuted }}>
                      RELATED PROJECT
                    </Text>
                    <Text style={{ fontSize: 14.5, fontWeight: '800', color: colors.text }} numberOfLines={2}>
                      {projectObj.title}
                    </Text>
                  </View>
                </View>
                <Badge label="Open" tone="purple" />
              </TouchableOpacity>
            ) : (
              <View style={styles.metaRow}>
                <FolderKanban size={16} color={colors.textMuted} />
                <Text style={{ fontSize: 13, color: colors.textMuted }}>General meeting (no linked project)</Text>
              </View>
            )}

            {guideObj && (
              <View style={[styles.metaRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider, paddingTop: 10 }]}>
                <Avatar name={guideObj.name} uri={guideObj.avatar} size={38} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textMuted }}>
                    FACULTY / GUIDE
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>{guideObj.name}</Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>{guideObj.email}</Text>
                </View>
              </View>
            )}
          </Card>

          {/* Notes & Outcomes */}
          <Card style={{ marginBottom: 14, gap: 10 }}>
            <View style={styles.rowBetween}>
              <View style={styles.metaRow}>
                <FileText size={16} color={colors.primary} />
                <Text style={{ fontSize: 14.5, fontWeight: '800', color: colors.text }}>
                  Notes &amp; Outcomes
                </Text>
              </View>
              {canEdit && (
                <TouchableOpacity
                  onPress={() => {
                    setNotesDraft(meeting.notes || '');
                    setOutcomesDraft(meeting.outcomes || '');
                    setNotesModal(true);
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>Edit</Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={{ gap: 4 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.textMuted }}>NOTES</Text>
              <Text style={{ fontSize: 13.5, color: colors.textSecondary, lineHeight: 19 }}>
                {meeting.notes || 'No meeting notes recorded yet.'}
              </Text>
            </View>
            <View style={{ gap: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider, paddingTop: 8 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.textMuted }}>OUTCOMES &amp; ACTION ITEMS</Text>
              <Text style={{ fontSize: 13.5, color: colors.textSecondary, lineHeight: 19 }}>
                {meeting.outcomes || 'No outcomes recorded yet.'}
              </Text>
            </View>
          </Card>

          {/* Participating Students */}
          <Card style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 14.5, fontWeight: '800', color: colors.text }}>
                Participating Students ({participants.length})
              </Text>
              <Users size={16} color={colors.textMuted} />
            </View>
            {participants.length === 0 ? (
              <Text style={{ fontSize: 13, color: colors.textMuted }}>No participants joined yet.</Text>
            ) : (
              participants.map((p, idx) => {
                const person = typeof p === 'object' ? p : null;
                return (
                  <View key={person?._id || `${idx}`} style={styles.metaRow}>
                    <Avatar name={person?.name || 'User'} uri={person?.avatar} size={34} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.text }}>
                        {person?.name || String(p)}
                      </Text>
                      {person?.email ? (
                        <Text style={{ fontSize: 11.5, color: colors.textMuted }}>{person.email}</Text>
                      ) : null}
                    </View>
                    <CheckCircle2 size={15} color={colors.success} />
                  </View>
                );
              })
            )}
          </Card>
        </ScreenContainer>
      ) : null}

      <Modal visible={notesModal} transparent animationType="slide" onRequestClose={() => setNotesModal(false)}>
        <KeyboardModalSheet onClose={() => setNotesModal(false)}>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
              Update Notes &amp; Outcomes
            </Text>
            <TouchableOpacity onPress={() => setNotesModal(false)}>
              <X size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          <InputField
            label="Meeting Notes"
            value={notesDraft}
            onChangeText={setNotesDraft}
            multiline
            placeholder="Key discussion points..."
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />
          <InputField
            label="Outcomes & Action Items"
            value={outcomesDraft}
            onChangeText={setOutcomesDraft}
            multiline
            placeholder="Decisions made and next steps..."
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />
          <Button title="Save Notes" onPress={handleSaveNotes} loading={savingNotes} />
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
  iconBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  scheduleGrid: {
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
});
