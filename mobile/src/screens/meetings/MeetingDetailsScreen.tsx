import React, { useCallback, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ban, Calendar, Clock, Edit3, ExternalLink, MapPin, Trash2, UserPlus, Users } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Avatar,
  Badge,
  Button,
  Card,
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

type Props = NativeStackScreenProps<any, 'MeetingDetails'>;

export const MeetingDetailsScreen: React.FC<Props> = ({ route, navigation }) => {
  const { id } = route.params || {};
  const { user } = useAuth();
  const { colors } = useTheme();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handleCancelMeeting = () => {
    Alert.alert('Cancel Meeting', 'Mark this meeting as cancelled?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          try {
            await meetingService.updateMeeting(id, { status: 'cancelled' });
            await loadMeeting();
          } catch (err) {
            Alert.alert('Error', getErrorMessage(err));
          }
        },
      },
    ]);
  };

  const handleJoin = async () => {
    setJoining(true);
    try {
      const res = await meetingService.joinMeeting(id);
      if (res.success) {
        Alert.alert('Joined', 'Your participation has been recorded.');
        await loadMeeting();
      } else {
        Alert.alert('Notice', res.message || 'Could not join meeting.');
      }
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setJoining(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Meeting', 'Are you sure you want to delete this meeting?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await meetingService.deleteMeeting(id);
            navigation.goBack();
          } catch (err) {
            Alert.alert('Error', getErrorMessage(err));
          }
        },
      },
    ]);
  };

  const participants = Array.isArray(meeting?.participants) ? meeting!.participants : [];
  const organizer = meeting?.organizer && typeof meeting.organizer === 'object' ? meeting.organizer : null;
  const projectObj = meeting?.project && typeof meeting.project === 'object' ? meeting.project : null;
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
        showBack
        rightAction={
          canEdit && meeting ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('MeetingForm', { id })}
              style={[styles.iconBtn, { backgroundColor: colors.surface }]}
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
        <ScreenContainer edges={['left', 'right', 'bottom']}>
          <Card style={{ gap: 12, marginBottom: 14 }}>
            <View style={styles.rowBetween}>
              <Badge label={meeting.type} tone="info" />
              <StatusBadge status={meeting.status} />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '900', color: colors.text }}>
              {meeting.title}
            </Text>
            {meeting.description ? (
              <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 20 }}>
                {meeting.description}
              </Text>
            ) : null}

            <View style={styles.metaStack}>
              <View style={styles.metaRow}>
                <Calendar size={16} color={colors.primary} />
                <Text style={{ fontSize: 14, color: colors.text, fontWeight: '600' }}>
                  {formatDate(meeting.date)}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Clock size={16} color={colors.primary} />
                <Text style={{ fontSize: 14, color: colors.text, fontWeight: '600' }}>
                  {meeting.time || 'Scheduled Time'}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <MapPin size={16} color={colors.primary} />
                <Text style={{ fontSize: 14, color: colors.text, fontWeight: '600' }}>
                  {meeting.location || 'Online'}
                </Text>
              </View>
              {projectObj ? (
                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate('ProjectDetails', {
                      id: projectObj._id || projectObj.id,
                      title: projectObj.title,
                    })
                  }
                  style={styles.metaRow}
                >
                  <Badge label={`Project: ${projectObj.title}`} tone="purple" />
                </TouchableOpacity>
              ) : null}
            </View>

            {isMeetLink && (
              <Button
                title="Open Meeting Link"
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

          {organizer && (
            <Card style={{ marginBottom: 14, gap: 10 }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>Organizer</Text>
              <View style={styles.metaRow}>
                <Avatar name={organizer.name} uri={organizer.avatar} size={38} />
                <View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                    {organizer.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>{organizer.email}</Text>
                </View>
              </View>
            </Card>
          )}

          <Card style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                Participants ({participants.length})
              </Text>
              <Users size={16} color={colors.textMuted} />
            </View>
            {participants.length === 0 ? (
              <Text style={{ fontSize: 13, color: colors.textMuted }}>
                No participants joined yet.
              </Text>
            ) : (
              participants.map((p, idx) => {
                const person = typeof p === 'object' ? p : null;
                return (
                  <View key={person?._id || `${idx}`} style={styles.metaRow}>
                    <Avatar name={person?.name || 'User'} uri={person?.avatar} size={34} />
                    <View>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                        {person?.name || String(p)}
                      </Text>
                      {person?.email ? (
                        <Text style={{ fontSize: 11, color: colors.textMuted }}>{person.email}</Text>
                      ) : null}
                    </View>
                  </View>
                );
              })
            )}
          </Card>
        </ScreenContainer>
      ) : null}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaStack: { gap: 8, marginTop: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
});
