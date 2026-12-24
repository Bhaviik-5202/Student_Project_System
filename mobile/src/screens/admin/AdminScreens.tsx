import React, { useCallback, useEffect, useState } from 'react';
import {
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
  Mail,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { StatusPopup, StatusPopupType } from '../../components/StatusPopup';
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
  SelectPickerField,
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
  const safe = useSmartSafeInsets();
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
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(28, safe.bottom + 16) }]}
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
const DEFAULT_SYSTEM_SETTINGS = {
  systemName: 'Student Project System',
  academicYear: '2025-26',
  currentSemester: 'Semester 7',
  maintenanceMode: false,
  emailNotifications: true,
  autoAssignGuides: false,
};

const ACADEMIC_YEAR_OPTIONS = [
  { label: '2024-25', value: '2024-25' },
  { label: '2025-26', value: '2025-26' },
  { label: '2026-27', value: '2026-27' },
  { label: '2027-28', value: '2027-28' },
];

const SEMESTER_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  label: `Semester ${n}`,
  value: `Semester ${n}`,
}));

interface PopupState {
  visible: boolean;
  type: StatusPopupType;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
}

const CLOSED_POPUP: PopupState = {
  visible: false,
  type: 'info',
  title: '',
  message: '',
};

export const SystemSettingsScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<Record<string, any>>(DEFAULT_SYSTEM_SETTINGS);
  const [initialSettings, setInitialSettings] = useState<Record<string, any>>(DEFAULT_SYSTEM_SETTINGS);
  const [popup, setPopup] = useState<PopupState>(CLOSED_POPUP);

  const loadSettings = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await adminService.getSystemSettings();
      const merged = { ...DEFAULT_SYSTEM_SETTINGS, ...(data || {}) };
      setSettings(merged);
      setInitialSettings(merged);
    } catch (err) {
      if (isRefresh) {
        setPopup({
          visible: true,
          type: 'error',
          title: 'Refresh Failed',
          message: getErrorMessage(err, 'Could not load system settings.'),
        });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings(false);
  }, [loadSettings]);

  const isDirty =
    JSON.stringify({
      systemName: settings.systemName,
      academicYear: settings.academicYear,
      currentSemester: settings.currentSemester,
      maintenanceMode: Boolean(settings.maintenanceMode),
      emailNotifications: Boolean(settings.emailNotifications),
      autoAssignGuides: Boolean(settings.autoAssignGuides),
    }) !==
    JSON.stringify({
      systemName: initialSettings.systemName,
      academicYear: initialSettings.academicYear,
      currentSemester: initialSettings.currentSemester,
      maintenanceMode: Boolean(initialSettings.maintenanceMode),
      emailNotifications: Boolean(initialSettings.emailNotifications),
      autoAssignGuides: Boolean(initialSettings.autoAssignGuides),
    });

  const handleToggleMaintenance = (nextVal: boolean) => {
    if (nextVal) {
      setPopup({
        visible: true,
        type: 'warning',
        title: 'Enable Maintenance?',
        message: 'Students and faculty will see a maintenance notice until turned off.',
        cancelLabel: 'Cancel',
        confirmLabel: 'Enable',
        onConfirm: () => {
          setSettings((p) => ({ ...p, maintenanceMode: true }));
          setPopup(CLOSED_POPUP);
        },
      });
    } else {
      setSettings((p) => ({ ...p, maintenanceMode: false }));
    }
  };

  const handleReset = () => {
    setSettings(initialSettings);
  };

  const handleSave = async () => {
    if (!String(settings.systemName || '').trim()) {
      setPopup({
        visible: true,
        type: 'warning',
        title: 'Missing Name',
        message: 'System Name cannot be empty.',
      });
      return;
    }

    setSaving(true);
    try {
      await adminService.bulkUpdateSystemSettings({
        ...settings,
        systemName: String(settings.systemName).trim(),
      });
      const saved = { ...settings, systemName: String(settings.systemName).trim() };
      setSettings(saved);
      setInitialSettings(saved);
      setPopup({
        visible: true,
        type: 'success',
        title: 'Settings Saved',
        message: 'Global configuration updated successfully.',
      });
    } catch (err) {
      setPopup({
        visible: true,
        type: 'error',
        title: 'Save Failed',
        message: getErrorMessage(err, 'Could not update system settings.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const yearOptions = ACADEMIC_YEAR_OPTIONS.some((o) => o.value === String(settings.academicYear || ''))
    ? ACADEMIC_YEAR_OPTIONS
    : [
        { label: String(settings.academicYear), value: String(settings.academicYear) },
        ...ACADEMIC_YEAR_OPTIONS,
      ];

  const semOptions = SEMESTER_OPTIONS.some((o) => o.value === String(settings.currentSemester || ''))
    ? SEMESTER_OPTIONS
    : [
        { label: String(settings.currentSemester), value: String(settings.currentSemester) },
        ...SEMESTER_OPTIONS,
      ];

  const isMaintenance = Boolean(settings.maintenanceMode);

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="System Settings"
        subtitle="Global Configuration"
        showBack
      />
      {loading ? (
        <LoadingState message="Loading settings..." />
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => {
            void loadSettings(true);
          }}
          contentStyle={{ paddingBottom: Math.max(28, safe.bottom + 18) }}
        >
          {/* Live Status Summary */}
          <Card
            style={[
              styles.summaryBanner,
              {
                borderColor: isMaintenance ? colors.warning : colors.border,
                backgroundColor: isMaintenance ? colors.warningSoft : colors.card,
              },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text, flex: 1 }} numberOfLines={1}>
                {String(settings.systemName || 'Student Project System')}
              </Text>
              <Badge
                label={isMaintenance ? 'Maintenance' : 'Online'}
                tone={isMaintenance ? 'warning' : 'success'}
              />
            </View>
            <View style={styles.chipMetaRow}>
              <Badge label={String(settings.academicYear || 'N/A')} tone="primary" />
              <Badge label={String(settings.currentSemester || 'N/A')} tone="info" />
              {isDirty ? <Badge label="Unsaved" tone="warning" /> : null}
            </View>
          </Card>

          {/* General Configuration */}
          <SectionHeader title="General" />
          <Card style={styles.sectionCard}>
            <InputField
              label="System Name"
              required
              value={String(settings.systemName || '')}
              onChangeText={(v) => setSettings((p) => ({ ...p, systemName: v }))}
              placeholder="Student Project System"
            />
            <View style={styles.twoCol}>
              <SelectPickerField
                label="Academic Year"
                compact
                style={styles.colItem}
                value={String(settings.academicYear || '')}
                onSelect={(v) => setSettings((p) => ({ ...p, academicYear: v }))}
                options={yearOptions}
              />
              <SelectPickerField
                label="Semester"
                compact
                style={styles.colItem}
                value={String(settings.currentSemester || '')}
                onSelect={(v) => setSettings((p) => ({ ...p, currentSemester: v }))}
                options={semOptions}
              />
            </View>
          </Card>

          {/* Automation & Notifications */}
          <SectionHeader title="Automation & Alerts" />
          <Card style={[styles.sectionCard, { paddingVertical: 6 }]}>
            <View style={styles.settingRow}>
              <View style={[styles.settingIcon, { backgroundColor: colors.primarySoft }]}>
                <Mail size={17} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Email Notifications
                </Text>
                <Text style={[styles.settingSub, { color: colors.textMuted }]}>
                  Send system updates and OTP alerts
                </Text>
              </View>
              <Switch
                value={Boolean(settings.emailNotifications)}
                onValueChange={(v) => setSettings((p) => ({ ...p, emailNotifications: v }))}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#ffffff"
              />
            </View>

            <View style={[styles.settingRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider }]}>
              <View style={[styles.settingIcon, { backgroundColor: colors.purpleSoft }]}>
                <Sparkles size={17} color={colors.purple} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Auto-Assign Guides
                </Text>
                <Text style={[styles.settingSub, { color: colors.textMuted }]}>
                  Balance faculty mentors automatically
                </Text>
              </View>
              <Switch
                value={Boolean(settings.autoAssignGuides)}
                onValueChange={(v) => setSettings((p) => ({ ...p, autoAssignGuides: v }))}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#ffffff"
              />
            </View>
          </Card>

          {/* Availability */}
          <SectionHeader title="System Availability" />
          <Card
            style={[
              styles.sectionCard,
              { paddingVertical: 6 },
              isMaintenance && { borderColor: colors.warning },
            ]}
          >
            <View style={styles.settingRow}>
              <View style={[styles.settingIcon, { backgroundColor: colors.warningSoft }]}>
                <ShieldAlert size={17} color={colors.warning} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Maintenance Mode
                </Text>
                <Text style={[styles.settingSub, { color: colors.textMuted }]}>
                  Restrict access during updates
                </Text>
              </View>
              <Switch
                value={isMaintenance}
                onValueChange={handleToggleMaintenance}
                trackColor={{ false: colors.border, true: colors.warning }}
                thumbColor="#ffffff"
              />
            </View>
          </Card>

          <View style={styles.saveActions}>
            {isDirty && (
              <Button
                title="Reset"
                variant="outline"
                onPress={handleReset}
                icon={<RotateCcw size={15} color={colors.text} />}
                style={{ minWidth: 104 }}
              />
            )}
            <Button
              title="Save Changes"
              onPress={handleSave}
              loading={saving}
              icon={<Save size={16} color="#ffffff" />}
              style={{ flex: 1 }}
            />
          </View>
        </ScreenContainer>
      )}

      <StatusPopup
        visible={popup.visible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        confirmLabel={popup.confirmLabel}
        cancelLabel={popup.cancelLabel}
        onConfirm={popup.onConfirm}
        onClose={() => setPopup(CLOSED_POPUP)}
      />
    </ScreenContainer>
  );
};

/* ─── Backups Screen ────────────────────────────────────────────── */
export const BackupsScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [popup, setPopup] = useState<PopupState>(CLOSED_POPUP);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminService.getBackups();
      setBackups(list);
    } catch (err) {
      setPopup({
        visible: true,
        type: 'error',
        title: 'Load Failed',
        message: getErrorMessage(err, 'Could not load database backups.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      await adminService.createBackup({ type: 'Full' });
      setPopup({
        visible: true,
        type: 'success',
        title: 'Backup Created',
        message: 'Manual backup snapshot triggered.',
      });
      await load();
    } catch (err) {
      setPopup({
        visible: true,
        type: 'error',
        title: 'Backup Failed',
        message: getErrorMessage(err),
      });
    } finally {
      setCreating(false);
    }
  };

  const handleRestore = (b: BackupEntry) => {
    setPopup({
      visible: true,
      type: 'warning',
      title: 'Restore Backup?',
      message: `Restore "${b.name}" now?`,
      cancelLabel: 'Cancel',
      confirmLabel: 'Restore',
      onConfirm: async () => {
        setPopup(CLOSED_POPUP);
        try {
          await adminService.restoreBackup(b.id);
          setPopup({
            visible: true,
            type: 'success',
            title: 'Restored',
            message: 'Backup restored successfully.',
          });
        } catch (err) {
          setPopup({
            visible: true,
            type: 'error',
            title: 'Restore Failed',
            message: getErrorMessage(err),
          });
        }
      },
    });
  };

  const handleDelete = (b: BackupEntry) => {
    setPopup({
      visible: true,
      type: 'error',
      title: 'Delete Backup?',
      message: `Remove "${b.name}" permanently?`,
      cancelLabel: 'Cancel',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        setPopup(CLOSED_POPUP);
        try {
          await adminService.deleteBackup(b.id);
          await load();
        } catch (err) {
          setPopup({
            visible: true,
            type: 'error',
            title: 'Delete Failed',
            message: getErrorMessage(err),
          });
        }
      },
    });
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Database Backups"
        showBack
      />
      {loading ? (
        <LoadingState message="Loading backups..." />
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={loading}
          onRefresh={load}
          contentStyle={{ paddingBottom: 88 }}
        >
          <View style={{ gap: 10 }}>
            {backups.length === 0 ? (
              <EmptyState title="No backups" message="Trigger a manual backup using + below." />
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
                      onPress={() => handleRestore(b)}
                      icon={<RotateCcw size={14} color={colors.text} />}
                      style={{ flex: 1, paddingVertical: 8 }}
                    />
                    <Button
                      title="Delete"
                      variant="danger"
                      onPress={() => handleDelete(b)}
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

      <TouchableOpacity
        activeOpacity={0.85}
        disabled={creating}
        onPress={handleCreate}
        style={[
          styles.fab,
          {
            backgroundColor: colors.primary,
            bottom: Math.max(16, safe.bottom + 12),
            opacity: creating ? 0.65 : 1,
          },
        ]}
        accessibilityLabel="Create database backup"
      >
        <Plus size={22} color="#ffffff" strokeWidth={2.4} />
      </TouchableOpacity>

      <StatusPopup
        visible={popup.visible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        confirmLabel={popup.confirmLabel}
        cancelLabel={popup.cancelLabel}
        onConfirm={popup.onConfirm}
        onClose={() => setPopup(CLOSED_POPUP)}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 18 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  list: { padding: 14, gap: 10, paddingBottom: 30 },
  summaryBanner: { marginBottom: 14, gap: 9 },
  chipMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sectionCard: { marginBottom: 14 },
  twoCol: { flexDirection: 'row', gap: 10 },
  colItem: { flex: 1 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: { fontSize: 14, fontWeight: '700' },
  settingSub: { fontSize: 11.5, marginTop: 1 },
  saveActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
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
