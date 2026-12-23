import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CalendarCheck } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { Button, Card, InputField, LoadingState, SelectPickerField } from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { meetingService } from '../../services/meetingService';
import { projectService } from '../../services/projectService';
import { Project } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';

type Props = NativeStackScreenProps<any, 'MeetingForm'>;

const MEETING_TYPE_OPTIONS = [
  { label: 'Project Review', value: 'review' },
  { label: 'Team Sync', value: 'team' },
  { label: 'Project Consultation', value: 'project' },
  { label: 'One-on-One', value: 'one_on_one' },
  { label: 'Faculty Discussion', value: 'faculty' },
];

export const MeetingFormScreen: React.FC<Props> = ({ route, navigation }) => {
  const editId = route.params?.id;
  const isEditing = Boolean(editId);
  const { colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [time, setTime] = useState('10:30 AM');
  const [type, setType] = useState('review');
  const [location, setLocation] = useState('Online');
  const [projectId, setProjectId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const projRes = await projectService.getAllProjects({ limit: 50 });
        setProjects(projRes.projects);

        if (isEditing && editId) {
          const m = await meetingService.getMeetingById(editId);
          setTitle(m.title || '');
          setDescription(m.description || '');
          setDate(m.date ? new Date(m.date).toISOString().slice(0, 10) : date);
          setTime(m.time || '10:30 AM');
          setType(m.type || 'review');
          setLocation(m.location || 'Online');
          setProjectId(
            m.project && typeof m.project === 'object'
              ? m.project._id || m.project.id || ''
              : (m.project as string) || ''
          );
        }
      } catch (err) {
        setErrorMsg(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [editId, isEditing]);

  const handleSave = async () => {
    setErrorMsg(null);
    if (!title.trim()) {
      setErrorMsg('Meeting title is required.');
      return;
    }
    const parsedDate = new Date(`${date}T23:59:00`);
    if (Number.isNaN(parsedDate.getTime())) {
      setErrorMsg('Please enter a valid date (YYYY-MM-DD).');
      return;
    }
    if (!isEditing && parsedDate.getTime() < Date.now() - 60000) {
      setErrorMsg('Meeting date cannot be in the past.');
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      date: new Date(`${date}T10:00:00`).toISOString(),
      time: time.trim(),
      type: type as any,
      location: location.trim() || 'Online',
      project: projectId || undefined,
    };

    setSaving(true);
    try {
      const res = isEditing && editId
        ? await meetingService.updateMeeting(editId, payload)
        : await meetingService.createMeeting(payload);

      if (res.success) {
        Alert.alert('Saved', isEditing ? 'Meeting updated.' : 'Meeting scheduled.');
        navigation.goBack();
      } else {
        setErrorMsg(res.message || 'Could not save meeting.');
      }
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title={isEditing ? 'Edit Meeting' : 'Schedule Meeting'}
        showBack
        showBell={false}
      />
      {loading ? (
        <LoadingState message="Loading form..." />
      ) : (
        <ScreenContainer edges={['left', 'right', 'bottom']}>
          {errorMsg && (
            <View style={[styles.banner, { backgroundColor: colors.errorSoft }]}>
              <Text style={{ color: colors.error, fontSize: 13, fontWeight: '600' }}>
                {errorMsg}
              </Text>
            </View>
          )}
          <Card>
            <InputField
              label="Meeting Title"
              required
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Sprint 2 Review"
            />
            <SelectPickerField
              label="Meeting Type"
              value={type}
              onSelect={setType}
              options={MEETING_TYPE_OPTIONS}
            />
            <SelectPickerField
              label="Related Project (optional)"
              value={projectId}
              onSelect={setProjectId}
              options={projects.map((p) => ({
                label: p.title,
                value: p._id || p.id || '',
                subtitle: p.code,
              }))}
            />
            <InputField
              label="Date (YYYY-MM-DD)"
              required
              value={date}
              onChangeText={setDate}
              placeholder="2026-12-15"
            />
            <InputField
              label="Time"
              value={time}
              onChangeText={setTime}
              placeholder="10:30 AM"
            />
            <InputField
              label="Location / Meet Link"
              value={location}
              onChangeText={setLocation}
              placeholder="Room 302 or Google Meet link"
            />
            <InputField
              label="Agenda / Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Topics to cover..."
              multiline
              style={{ minHeight: 80, textAlignVertical: 'top' }}
            />
            <Button
              title={isEditing ? 'Update Meeting' : 'Schedule Meeting'}
              onPress={handleSave}
              loading={saving}
              icon={<CalendarCheck size={16} color="#ffffff" />}
            />
          </Card>
        </ScreenContainer>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  banner: { padding: 12, borderRadius: 12, marginBottom: 14 },
});
