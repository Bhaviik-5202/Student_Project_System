import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Activity,
  Award,
  BarChart3,
  Database,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InputField,
  LoadingState,
  ProgressBar,
  SectionHeader,
  StatCard,
  StatusBadge,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { adminService } from '../../services/adminService';
import { AuditLogEntry, BackupEntry } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDateTime } from '../../utils/formatters';

/* ─── Admin Analytics Screen ────────────────────────────────────── */
export const AnalyticsScreen: React.FC = () => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<Record<string, any>>({});
  const [grades, setGrades] = useState<Array<Record<string, any>>>([]);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [rep, grd] = await Promise.all([
        adminService.getReportsAnalytics(),
        adminService.getGradeDistribution(),
      ]);
      setReports(rep);
      setGrades(grd);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const summary = reports.summary || {};
  const statusDist: Array<{ label: string; count: number; color?: string }> =
    reports.statusDistribution || [];

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Analytics & Reports" subtitle="Institutional Metrics" showBack />
      {loading ? (
        <LoadingState message="Calculating analytics..." />
      ) : error ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => load(true)}
        >
          <View style={styles.grid}>
            <StatCard
              title="Total Projects"
              value={summary.totalProjects ?? 0}
              tintBg={colors.primarySoft}
              icon={<BarChart3 size={18} color={colors.primary} />}
            />
            <StatCard
              title="Completed"
              value={summary.completedProjects ?? 0}
              tintBg={colors.successSoft}
              icon={<Award size={18} color={colors.success} />}
            />
            <StatCard
              title="Students"
              value={summary.totalStudents ?? 0}
              subtitle={`${summary.activeStudents ?? 0} active`}
              tintBg={colors.infoSoft}
              icon={<Activity size={18} color={colors.info} />}
            />
            <StatCard
              title="Faculty"
              value={summary.totalFaculty ?? 0}
              subtitle={`${summary.activeFaculty ?? 0} active`}
              tintBg={colors.purpleSoft}
              icon={<Activity size={18} color={colors.purple} />}
            />
          </View>

          <SectionHeader title="Project Status Breakdown" />
          <Card style={{ gap: 12, marginBottom: 16 }}>
            {statusDist.map((item) => {
              const total = Math.max(1, summary.totalProjects || 1);
              const pct = Math.round(((item.count || 0) / total) * 100);
              return (
                <View key={item.label} style={{ gap: 5 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                      {item.label}
                    </Text>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textSecondary }}>
                      {item.count} ({pct}%)
                    </Text>
                  </View>
                  <ProgressBar value={pct} color={item.color || colors.primary} />
                </View>
              );
            })}
          </Card>

          <SectionHeader title="Grade Distribution by Category" />
          <View style={{ gap: 10 }}>
            {grades.map((g, idx) => (
              <Card key={g.id || `${idx}`} style={{ gap: 6 }}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                    {g.name}
                  </Text>
                  <Badge label={`Avg ${g.avgGrade}%`} tone="success" />
                </View>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  A: {g.a} • B: {g.b} • C: {g.c} • D: {g.d} • F: {g.f}
                </Text>
              </Card>
            ))}
          </View>
        </ScreenContainer>
      )}
    </ScreenContainer>
  );
};

/* ─── Audit Logs Screen ─────────────────────────────────────────── */
export const AuditLogsScreen: React.FC = () => {
  const { colors } = useTheme();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await adminService.getAuditLogs({ limit: 50 });
      setLogs(list);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Audit Logs" subtitle="Security & System Events" showBack />
      {loading && logs.length === 0 ? (
        <LoadingState message="Loading audit trail..." />
      ) : error && logs.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[colors.primary]} />
          }
          renderItem={({ item }) => (
            <Card style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                  {item.action}
                </Text>
                <StatusBadge status={item.status} />
              </View>
              {item.details ? (
                <Text style={{ fontSize: 13, color: colors.textSecondary }}>{item.details}</Text>
              ) : null}
              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                {formatDateTime(item.createdAt)} {item.ip ? `• IP ${item.ip}` : ''}
              </Text>
            </Card>
          )}
          ListEmptyComponent={<EmptyState title="No audit logs" message="Security events will appear here." />}
        />
      )}
    </ScreenContainer>
  );
};

/* ─── System Settings Screen ────────────────────────────────────── */
export const SystemSettingsScreen: React.FC = () => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<Record<string, any>>({
    systemName: 'Student Project System',
    academicYear: '2025-2026',
    currentSemester: 'Semester 7',
    maintenanceMode: false,
    emailNotifications: true,
    autoAssignGuides: false,
  });

  useEffect(() => {
    adminService
      .getSystemSettings()
      .then((data) => {
        if (data && Object.keys(data).length > 0) {
          setSettings((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminService.bulkUpdateSystemSettings(settings);
      Alert.alert('Saved', 'System settings updated successfully.');
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="System Settings" subtitle="Global Configuration" showBack />
      {loading ? (
        <LoadingState message="Loading settings..." />
      ) : (
        <ScreenContainer edges={['left', 'right', 'bottom']}>
          <Card>
            <InputField
              label="System Name"
              value={String(settings.systemName || '')}
              onChangeText={(v) => setSettings((p) => ({ ...p, systemName: v }))}
            />
            <InputField
              label="Active Academic Year"
              value={String(settings.academicYear || '')}
              onChangeText={(v) => setSettings((p) => ({ ...p, academicYear: v }))}
            />
            <InputField
              label="Current Semester"
              value={String(settings.currentSemester || '')}
              onChangeText={(v) => setSettings((p) => ({ ...p, currentSemester: v }))}
            />

            <View style={[styles.switchRow, { borderTopColor: colors.divider }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                Email Notifications
              </Text>
              <Switch
                value={Boolean(settings.emailNotifications)}
                onValueChange={(v) => setSettings((p) => ({ ...p, emailNotifications: v }))}
              />
            </View>
            <View style={[styles.switchRow, { borderTopColor: colors.divider }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                Maintenance Mode
              </Text>
              <Switch
                value={Boolean(settings.maintenanceMode)}
                onValueChange={(v) => setSettings((p) => ({ ...p, maintenanceMode: v }))}
              />
            </View>

            <Button
              title="Save Configuration"
              onPress={handleSave}
              loading={saving}
              icon={<Save size={16} color="#ffffff" />}
              style={{ marginTop: 12 }}
            />
          </Card>
        </ScreenContainer>
      )}
    </ScreenContainer>
  );
};

/* ─── Backups Screen ────────────────────────────────────────────── */
export const BackupsScreen: React.FC = () => {
  const { colors } = useTheme();
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminService.getBackups();
      setBackups(list);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      await adminService.createBackup({ type: 'Full' });
      Alert.alert('Backup Created', 'Manual backup snapshot triggered.');
      await load();
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Database Backups"
        showBack
        rightAction={
          <TouchableOpacity
            onPress={handleCreate}
            disabled={creating}
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
          >
            <Plus size={18} color="#ffffff" />
          </TouchableOpacity>
        }
      />
      {loading ? (
        <LoadingState message="Loading backups..." />
      ) : (
        <ScreenContainer edges={['left', 'right', 'bottom']} refreshing={loading} onRefresh={load}>
          <View style={{ gap: 10 }}>
            {backups.length === 0 ? (
              <EmptyState title="No backups" message="Trigger a manual backup using + above." />
            ) : (
              backups.map((b) => (
                <Card key={b.id || b._id} style={{ gap: 8 }}>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                      <Database size={18} color={colors.primary} />
                      <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text, flex: 1 }}>
                        {b.name}
                      </Text>
                    </View>
                    <StatusBadge status={b.status} />
                  </View>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {b.type} • {b.size} • {b.date}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Button
                      title="Restore"
                      variant="secondary"
                      onPress={() =>
                        adminService.restoreBackup(b.id).then(() => Alert.alert('Restored', 'Backup restored.'))
                      }
                      icon={<RotateCcw size={14} color={colors.text} />}
                      style={{ flex: 1, paddingVertical: 8 }}
                    />
                    <Button
                      title="Delete"
                      variant="danger"
                      onPress={() =>
                        adminService.deleteBackup(b.id).then(load)
                      }
                      icon={<Trash2 size={14} color="#ffffff" />}
                      style={{ flex: 1, paddingVertical: 8 }}
                    />
                  </View>
                </Card>
              ))
            )}
          </View>
        </ScreenContainer>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 18 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  list: { padding: 16, gap: 10, paddingBottom: 30 },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  addBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
