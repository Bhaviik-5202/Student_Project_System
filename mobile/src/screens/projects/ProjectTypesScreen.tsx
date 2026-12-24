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
import { KeyboardModalSheet } from '../../components/KeyboardModalBackdrop';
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
  const [typeErrors, setTypeErrors] = useState<Record<string, string>>({});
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
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Name is required.';
    if (!category.trim()) errs.category = 'Category is required.';
    if (!department.trim()) errs.department = 'Department is required.';
    if (!duration.trim()) errs.duration = 'Duration is required.';
    const maxNum = Number(maxStudents);
    if (!maxStudents.trim() || Number.isNaN(maxNum) || maxNum < 1 || maxNum > 20) {
      errs.maxStudents = 'Enter a team size between 1 and 20.';
    }
    if (!description.trim()) errs.description = 'Description is required.';
    setTypeErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      await projectService.createProjectType({
        name: name.trim(),
        category: category.trim(),
        department: department.trim(),
        duration: duration.trim(),
        maxStudents: maxNum,
        description: description.trim(),
        status: 'Active',
      });
      setModalOpen(false);
      setName('');
      setDescription('');
      setTypeErrors({});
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
        <KeyboardModalSheet onClose={() => setModalOpen(false)}>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
                New Project Type
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField
              label="Name"
              required
              value={name}
              onChangeText={(v) => { setName(v); setTypeErrors((p) => { const n = { ...p }; delete n.name; return n; }); }}
              error={typeErrors.name}
              placeholder="e.g. Major Capstone"
            />
            <InputField
              label="Category"
              required
              value={category}
              onChangeText={(v) => { setCategory(v); setTypeErrors((p) => { const n = { ...p }; delete n.category; return n; }); }}
              error={typeErrors.category}
            />
            <InputField
              label="Department"
              required
              value={department}
              onChangeText={(v) => { setDepartment(v); setTypeErrors((p) => { const n = { ...p }; delete n.department; return n; }); }}
              error={typeErrors.department}
            />
            <InputField
              label="Duration"
              required
              value={duration}
              onChangeText={(v) => { setDuration(v); setTypeErrors((p) => { const n = { ...p }; delete n.duration; return n; }); }}
              error={typeErrors.duration}
            />
            <InputField
              label="Max Students"
              required
              value={maxStudents}
              onChangeText={(v) => { setMaxStudents(v); setTypeErrors((p) => { const n = { ...p }; delete n.maxStudents; return n; }); }}
              error={typeErrors.maxStudents}
              keyboardType="number-pad"
            />
            <InputField
              label="Description"
              required
              value={description}
              onChangeText={(v) => { setDescription(v); setTypeErrors((p) => { const n = { ...p }; delete n.description; return n; }); }}
              error={typeErrors.description}
              multiline
              style={{ minHeight: 70, textAlignVertical: 'top' }}
            />
            <Button title="Create Project Type" onPress={handleCreate} loading={saving} />
        </KeyboardModalSheet>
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
