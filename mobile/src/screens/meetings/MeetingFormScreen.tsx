import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CalendarCheck } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { DatePickerField, parseISODate, toISODate } from '../../components/DatePickerField';
import {
  TimePickerField,
  combineDateAndTime,
  formatTime12h,
  getNextAvailableSlot,
  isTimeInPast,
} from '../../components/TimePickerField';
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

function extractTimeFromDate(iso?: string): string {
  if (!iso) return getNextAvailableSlot();
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return getNextAvailableSlot();
  const h24 = d.getHours();
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mins = d.getMinutes() - (d.getMinutes() % 5);
  return formatTime12h(hour12, mins, period);
}

export const MeetingFormScreen: React.FC<Props> = ({ route, navigation }) => {
  const editId = route.params?.id;
  const isEditing = Boolean(editId);
  const { colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [outcomes, setOutcomes] = useState('');
  const [date, setDate] = useState(() => toISODate(new Date()));
  const [time, setTime] = useState(() => getNextAvailableSlot());
  const [type, setType] = useState('review');
  const [location, setLocation] = useState('Online');
  const [projectId, setProjectId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  useEffect(() => {
    const load = async () => {
      try {
        const projRes = await projectService.getAllProjects({ limit: 50 });
        setProjects(projRes.projects);

        if (isEditing && editId) {
          const m = await meetingService.getMeetingById(editId);
          setTitle(m.title || '');
          setDescription(m.description || '');
          setNotes(m.notes || '');
          setOutcomes(m.outcomes || '');
          setDate(m.date ? toISODate(new Date(m.date)) : toISODate(new Date()));
          setTime(m.time || extractTimeFromDate(m.date));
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

  const handleDateChange = (nextIso: string) => {
    setDate(nextIso);
    clearError('date');
    if (nextIso === toISODate(new Date()) && time && isTimeInPast(nextIso, time)) {
      const nextSlot = getNextAvailableSlot();
      setTime(isTimeInPast(nextIso, nextSlot) ? '' : nextSlot);
      clearError('time');
    } else if (nextIso && time && !isTimeInPast(nextIso, time)) {
      clearError('time');
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setErrorMsg(null);
    const errs: Record<string, string> = {};

    const cleanTitle = title.trim();
    if (!cleanTitle) errs.title = 'Meeting title is required.';
    else if (cleanTitle.length < 3) errs.title = 'Title must be at least 3 characters.';

    if (!type) errs.type = 'Please select a meeting type.';

    const parsedDate = parseISODate(date);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!date || !parsedDate) {
      errs.date = 'Please select a meeting date.';
    } else if (!isEditing && parsedDate < today) {
      errs.date = 'Meeting date cannot be in the past.';
    }

    if (!time) {
      errs.time = 'Please select a meeting time.';
    } else if (!isEditing && date && parsedDate) {
      const combined = combineDateAndTime(date, time);
      if (!combined) {
        errs.time = 'Invalid meeting time.';
      } else if (combined.getTime() < Date.now() - 30000) {
        errs.time = 'Selected date and time cannot be in the past.';
      }
    }

    if (!location.trim()) {
      errs.location = 'Location or meeting link is required.';
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setErrorMsg('Please fix the highlighted fields below.');
      return;
    }

    const combinedDateTime = combineDateAndTime(date, time);
    if (!combinedDateTime) {
      setErrorMsg('Unable to combine date and time. Please select again.');
      return;
    }

    const payload = {
      title: cleanTitle,
      description: description.trim() || undefined,
      notes: notes.trim() || undefined,
      outcomes: outcomes.trim() || undefined,
      date: combinedDateTime.toISOString(),
      time: time.trim(),
      type: type as any,
      location: location.trim(),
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
        subtitle={isEditing ? 'Update schedule & venue' : 'Pick a future date and time'}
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
              onChangeText={(v) => {
                setTitle(v);
                clearError('title');
              }}
              error={fieldErrors.title}
              placeholder="e.g. Sprint 2 Review"
            />
            <SelectPickerField
              label="Meeting Type"
              required
              value={type}
              error={fieldErrors.type}
              onSelect={(v) => {
                setType(v);
                clearError('type');
              }}
              options={MEETING_TYPE_OPTIONS}
            />
            <SelectPickerField
              label="Related Project (optional)"
              value={projectId}
              onSelect={setProjectId}
              placeholder="Select a project"
              options={projects.map((p) => ({
                label: p.title,
                value: p._id || p.id || '',
                subtitle: p.code,
              }))}
            />
            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <DatePickerField
                  label="Date"
                  required
                  value={date}
                  onChange={handleDateChange}
                  error={fieldErrors.date}
                  allowClear={false}
                  placeholder="Select date"
                  minDate={isEditing ? new Date(2020, 0, 1) : undefined}
                />
              </View>
              <View style={{ flex: 1 }}>
                <TimePickerField
                  label="Time"
                  required
                  value={time}
                  selectedDateIso={date}
                  disallowPast={!isEditing}
                  onChange={(t) => {
                    setTime(t);
                    clearError('time');
                  }}
                  error={fieldErrors.time}
                  placeholder="Select time"
                />
              </View>
            </View>
            <InputField
              label="Location / Meet Link"
              required
              value={location}
              onChangeText={(v) => {
                setLocation(v);
                clearError('location');
              }}
              error={fieldErrors.location}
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
            <InputField
              label="Meeting Notes (optional)"
              value={notes}
              onChangeText={setNotes}
              placeholder="Preparation or discussion notes..."
              multiline
              style={{ minHeight: 70, textAlignVertical: 'top' }}
            />
            <InputField
              label="Outcomes & Action Items (optional)"
              value={outcomes}
              onChangeText={setOutcomes}
              placeholder="Decisions made and follow-up items..."
              multiline
              style={{ minHeight: 70, textAlignVertical: 'top' }}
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
  row2: { flexDirection: 'row', gap: 10 },
});
