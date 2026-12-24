import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Award, CheckCircle2, Users, X } from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  SearchBar,
  SectionHeader,
  SelectPickerField,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { projectService } from '../../services/projectService';
import { Project, User } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';

export const GuideAllocationScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const [faculty, setFaculty] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedGuideId, setSelectedGuideId] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [facList, projRes] = await Promise.all([
        projectService.getActiveFaculty(''),
        projectService.getAllProjects({ limit: 100 }),
      ]);
      setFaculty(facList);
      setProjects(projRes.projects);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const unassigned = useMemo(() => projects.filter((p) => !p.guide), [projects]);

  const filteredFaculty = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return faculty;
    return faculty.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.department || '').toLowerCase().includes(q)
    );
  }, [faculty, search]);

  const getGuidedCount = (facultyId: string) =>
    projects.filter((p) => {
      const gId = typeof p.guide === 'object' ? p.guide?._id || p.guide?.id : p.guide;
      return gId === facultyId;
    }).length;

  const handleAssign = async () => {
    if (!selectedProject || !selectedGuideId) {
      Alert.alert('Select Guide', 'Please choose a faculty guide.');
      return;
    }
    setSaving(true);
    try {
      await projectService.assignGuide(
        selectedProject._id || selectedProject.id || '',
        selectedGuideId
      );
      setSelectedProject(null);
      setSelectedGuideId('');
      await loadData(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Guide Allocation" subtitle="Faculty Workload & Mentors" showBack />
      {loading && projects.length === 0 ? (
        <LoadingState message="Loading faculty & projects..." />
      ) : error && projects.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => loadData(false)} />
        </View>
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
        >
          {unassigned.length > 0 && (
            <Card style={[styles.alertCard, { borderColor: colors.warning, backgroundColor: colors.warningSoft }]}>
              <Text style={[styles.alertTitle, { color: colors.warning }]}>
                {unassigned.length} Project{unassigned.length === 1 ? '' : 's'} Pending Guide
              </Text>
              <View style={styles.chipWrap}>
                {unassigned.slice(0, 6).map((p) => (
                  <TouchableOpacity
                    key={p._id || p.id}
                    onPress={() => {
                      setSelectedProject(p);
                      setSelectedGuideId('');
                    }}
                    style={[styles.assignPill, { backgroundColor: colors.card, borderColor: colors.border }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                      {p.title}
                    </Text>
                    <Badge label="Assign" tone="warning" />
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Filter faculty by name or department..."
          />

          <SectionHeader title={`Faculty Mentors (${filteredFaculty.length})`} />
          {filteredFaculty.length === 0 ? (
            <EmptyState title="No faculty found" message="No active faculty match your filter." />
          ) : (
            <View style={{ gap: 10 }}>
              {filteredFaculty.map((f) => {
                const fid = f._id || f.id || '';
                const count = getGuidedCount(fid);
                return (
                  <Card key={fid} style={styles.facultyCard}>
                    <View style={[styles.iconBox, { backgroundColor: colors.purpleSoft }]}>
                      <Award size={20} color={colors.purple} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                        {f.name}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                        {f.department || 'Faculty'} • {f.email}
                      </Text>
                    </View>
                    <Badge
                      label={`${count} Project${count === 1 ? '' : 's'}`}
                      tone={count > 0 ? 'primary' : 'neutral'}
                    />
                  </Card>
                );
              })}
            </View>
          )}
        </ScreenContainer>
      )}

      <Modal visible={Boolean(selectedProject)} transparent animationType="slide" onRequestClose={() => setSelectedProject(null)}>
        <Pressable style={styles.backdrop} onPress={() => setSelectedProject(null)}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: Math.max(24, safe.bottom + 14) }]} onPress={() => {}}>
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, flex: 1 }}>
                Assign Guide to {selectedProject?.title}
              </Text>
              <TouchableOpacity onPress={() => setSelectedProject(null)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <SelectPickerField
              label="Faculty Guide"
              required
              value={selectedGuideId}
              onSelect={setSelectedGuideId}
              options={faculty.map((f) => ({
                label: f.name,
                value: f._id || f.id || '',
                subtitle: `${f.department || ''} • ${getGuidedCount(f._id || f.id || '')} assigned`,
              }))}
            />
            <Button
              title="Assign Guide"
              onPress={handleAssign}
              loading={saving}
              icon={<CheckCircle2 size={16} color="#ffffff" />}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  alertCard: { marginBottom: 14, gap: 10 },
  alertTitle: { fontSize: 14, fontWeight: '800' },
  chipWrap: { gap: 8 },
  assignPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  facultyCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 10 },
  dragHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
});
