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
import { Layers, Plus, Trash2, X } from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InputField,
  LoadingState,
  StatusBadge,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { projectService } from '../../services/projectService';
import { ProjectType } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';

export const ProjectTypesScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const [types, setTypes] = useState<ProjectType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Software Development');
  const [department, setDepartment] = useState('Computer Engineering');
  const [duration, setDuration] = useState('16 Weeks');
  const [maxStudents, setMaxStudents] = useState('4');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadTypes = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await projectService.getProjectTypes();
      setTypes(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTypes(false);
  }, [loadTypes]);

  const handleCreate = async () => {
    if (!name.trim() || !description.trim()) {
      Alert.alert('Validation', 'Name and description are required.');
      return;
    }
    setSaving(true);
    try {
      await projectService.createProjectType({
        name: name.trim(),
        category: category.trim(),
        department: department.trim(),
        duration: duration.trim(),
        maxStudents: Number(maxStudents) || 4,
        description: description.trim(),
        status: 'Active',
      });
      setModalOpen(false);
      setName('');
      setDescription('');
      await loadTypes(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: ProjectType) => {
    const id = item._id || item.id || '';
    Alert.alert('Delete Project Type', `Delete "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await projectService.deleteProjectType(id);
            await loadTypes(true);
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
        title="Project Types"
        subtitle="Classifications & Team Limits"
        showBack
      />

      {loading && types.length === 0 ? (
        <LoadingState message="Loading project types..." />
      ) : error && types.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => loadTypes(false)} />
        </View>
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => loadTypes(true)}
          contentStyle={{ paddingBottom: 88 }}
        >
          {types.length === 0 ? (
            <EmptyState
              title="No project types configured"
              message="Create a project type to define team size and duration."
              actionLabel="Add Project Type"
              onAction={() => setModalOpen(true)}
            />
          ) : (
            <View style={{ gap: 12 }}>
              {types.map((t) => (
                <Card key={t._id || t.id} style={{ gap: 8 }}>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                      <Layers size={18} color={colors.primary} />
                      <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, flex: 1 }}>
                        {t.name}
                      </Text>
                    </View>
                    <StatusBadge status={t.status} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    <Badge label={t.category} tone="purple" />
                    <Badge label={t.department} tone="neutral" />
                    <Badge label={`${t.duration} • Max ${t.maxStudents}`} tone="info" />
                  </View>
                  <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 19 }}>
                    {t.description}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleDelete(t)}
                    style={{ alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 4 }}
                  >
                    <Trash2 size={14} color={colors.error} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.error }}>Delete</Text>
                  </TouchableOpacity>
                </Card>
              ))}
            </View>
          )}
        </ScreenContainer>
      )}

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setModalOpen(true)}
        style={[styles.fab, { backgroundColor: colors.primary, bottom: Math.max(16, safe.bottom + 12) }]}
        accessibilityLabel="New project type"
      >
        <Plus size={22} color="#ffffff" strokeWidth={2.4} />
      </TouchableOpacity>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setModalOpen(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: Math.max(24, safe.bottom + 14) }]} onPress={() => {}}>
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
                New Project Type
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField label="Name" required value={name} onChangeText={setName} placeholder="e.g. Major Capstone" />
            <InputField label="Category" value={category} onChangeText={setCategory} />
            <InputField label="Department" value={department} onChangeText={setDepartment} />
            <InputField label="Duration" value={duration} onChangeText={setDuration} />
            <InputField label="Max Students" value={maxStudents} onChangeText={setMaxStudents} keyboardType="number-pad" />
            <InputField
              label="Description"
              required
              value={description}
              onChangeText={setDescription}
              multiline
              style={{ minHeight: 70, textAlignVertical: 'top' }}
            />
            <Button title="Create Project Type" onPress={handleCreate} loading={saving} />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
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
