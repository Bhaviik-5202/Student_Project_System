import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  Activity,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Database,
  FolderKanban,
  GraduationCap,
  Layers,
  Send,
  Settings,
  Shield,
  Trash2,
  Users,
  XCircle,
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
  LoadingState,
  SectionHeader,
  StatCard,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { adminService } from '../../services/adminService';
import { AdminDashboardData } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDateTime } from '../../utils/formatters';

interface DeletionReqItem {
  _id?: string;
  id?: string;
  userEmail?: string;
  userName?: string;
  userRole?: string;
  reason?: string;
  status?: string;
  scheduledDeletionAt?: string;
  createdAt?: string;
  user?: { name?: string; email?: string; role?: string } | null;
}

export const AdminControlPanelScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const navigation = useNavigation<any>();

  const [stats, setStats] = useState<AdminDashboardData | null>(null);
  const [requests, setRequests] = useState<DeletionReqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [popup, setPopup] = useState<{
    visible: boolean;
    type: StatusPopupType;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm?: () => void;
  }>({ visible: false, type: 'info', title: '', message: '' });

  const closePopup = () =>
    setPopup({ visible: false, type: 'info', title: '', message: '' });

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [dash, delReqs] = await Promise.all([
        adminService.getAdminDashboard(),
        adminService.getDeletionRequests().catch(() => []),
      ]);
      setStats(dash);
      setRequests(delReqs as DeletionReqItem[]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load])
  );

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  const handleConfirmDelete = (req: DeletionReqItem) => {
    const id = req._id || req.id || '';
    const displayName = req.userName || req.user?.name || req.userEmail || 'this account';
    setPopup({
      visible: true,
      type: 'error',
      title: 'Permanently Delete Account?',
      message: `Confirm permanent removal of ${displayName}. This action cannot be undone.`,
      cancelLabel: 'Cancel',
      confirmLabel: 'Delete Permanently',
      onConfirm: async () => {
        closePopup();
        setBusyId(id);
        try {
          await adminService.confirmDeletionRequest(id);
          setPopup({
            visible: true,
            type: 'success',
            title: 'Account Deleted',
            message: `${displayName} has been permanently removed.`,
          });
          await load(true);
        } catch (err) {
          setPopup({
            visible: true,
            type: 'error',
            title: 'Action Failed',
            message: getErrorMessage(err),
          });
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  const handleRejectDelete = (req: DeletionReqItem) => {
    const id = req._id || req.id || '';
    setPopup({
      visible: true,
      type: 'warning',
      title: 'Reject Request?',
      message: 'The user will be notified that their deletion request was rejected.',
      cancelLabel: 'Cancel',
      confirmLabel: 'Reject',
      onConfirm: async () => {
        closePopup();
        setBusyId(id);
        try {
          await adminService.rejectDeletionRequest(id, 'Rejected by administrator.');
          setPopup({
            visible: true,
            type: 'success',
            title: 'Request Rejected',
            message: 'Deletion request has been rejected.',
          });
          await load(true);
        } catch (err) {
          setPopup({
            visible: true,
            type: 'error',
            title: 'Action Failed',
            message: getErrorMessage(err),
          });
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  const tools = [
    { label: 'User Management', sub: 'Accounts & roles', route: 'UserManagement', Icon: Shield, color: colors.indigo, bg: colors.indigoSoft },
    { label: 'Student Directory', sub: 'Enrollment records', route: 'StudentsList', Icon: GraduationCap, color: colors.success, bg: colors.successSoft },
    { label: 'Staff Management', sub: 'Faculty & guides', route: 'StaffList', Icon: Users, color: colors.purple, bg: colors.purpleSoft },
    { label: 'Guide Allocation', sub: 'Assign mentors', route: 'GuideAllocation', Icon: Award, color: colors.warning, bg: colors.warningSoft },
    { label: 'Project Types', sub: 'Categories & rules', route: 'ProjectTypes', Icon: Layers, color: colors.info, bg: colors.infoSoft },
    { label: 'Analytics & Reports', sub: 'Metrics & exports', route: 'Analytics', Icon: BarChart3, color: colors.primary, bg: colors.primarySoft },
    { label: 'Audit Logs', sub: 'Security events', route: 'AuditLogs', Icon: Activity, color: colors.error, bg: colors.errorSoft },
    { label: 'Database Backups', sub: 'Snapshots & restore', route: 'Backups', Icon: Database, color: colors.info, bg: colors.infoSoft },
    { label: 'Batch Operations', sub: 'Bulk alerts & export', route: 'BatchOperations', Icon: Send, color: colors.primary, bg: colors.primarySoft },
    { label: 'System Settings', sub: 'Global config', route: 'SystemSettings', Icon: Settings, color: colors.textSecondary, bg: colors.surface },
  ];

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Admin Control Panel"
        subtitle="System Governance & Actions"
      />
      {loading && !stats ? (
        <LoadingState message="Loading admin console..." />
      ) : error && !stats ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => load(true)}
          contentStyle={{ paddingBottom: Math.max(28, safe.bottom + 18) }}
        >
          <View style={styles.statsGrid}>
            <StatCard
              title="Total Users"
              value={stats?.totalUsers ?? 0}
              tintBg={colors.primarySoft}
              icon={<Users size={18} color={colors.primary} />}
            />
            <StatCard
              title="Projects"
              value={stats?.totalProjects ?? 0}
              subtitle={`${stats?.completionRate ?? 0}% complete`}
              tintBg={colors.infoSoft}
              icon={<FolderKanban size={18} color={colors.info} />}
            />
            <StatCard
              title="Active Students"
              value={stats?.activeStudents ?? 0}
              tintBg={colors.successSoft}
              icon={<GraduationCap size={18} color={colors.success} />}
            />
            <StatCard
              title="Pending Requests"
              value={pendingRequests.length}
              subtitle="Deletion queue"
              tintBg={pendingRequests.length > 0 ? colors.errorSoft : colors.surface}
              icon={
                <Trash2
                  size={18}
                  color={pendingRequests.length > 0 ? colors.error : colors.textMuted}
                />
              }
            />
          </View>

          <SectionHeader title={`Account Deletion Requests (${pendingRequests.length})`} />
          {pendingRequests.length === 0 ? (
            <EmptyState
              title="No pending requests"
              message="User account deletion requests will appear here for review."
            />
          ) : (
            <View style={{ gap: 10, marginBottom: 16 }}>
              {pendingRequests.map((req) => {
                const rid = req._id || req.id || '';
                const name = req.userName || req.user?.name || 'User';
                const email = req.userEmail || req.user?.email || '';
                const role = req.userRole || req.user?.role || 'member';
                return (
                  <Card key={rid} style={{ gap: 8, borderColor: colors.warning }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                          {name}
                        </Text>
                        {email ? (
                          <Text style={{ fontSize: 12, color: colors.textMuted }}>{email}</Text>
                        ) : null}
                      </View>
                      <Badge label={role} tone="warning" />
                    </View>
                    {req.reason ? (
                      <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
                        Reason: {req.reason}
                      </Text>
                    ) : null}
                    {req.scheduledDeletionAt ? (
                      <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
                        Auto-deletes: {formatDateTime(req.scheduledDeletionAt)}
                      </Text>
                    ) : null}
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <Button
                        title="Reject"
                        variant="outline"
                        loading={busyId === rid}
                        onPress={() => handleRejectDelete(req)}
                        icon={<XCircle size={15} color={colors.text} />}
                        style={{ flex: 1, paddingVertical: 8 }}
                      />
                      <Button
                        title="Confirm Delete"
                        variant="danger"
                        loading={busyId === rid}
                        onPress={() => handleConfirmDelete(req)}
                        icon={<CheckCircle2 size={15} color="#ffffff" />}
                        style={{ flex: 1, paddingVertical: 8 }}
                      />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          <SectionHeader title="Administrative Modules" />
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {tools.map((tool, idx) => {
              const Icon = tool.Icon;
              return (
                <TouchableOpacity
                  key={tool.route}
                  activeOpacity={0.72}
                  onPress={() => navigation.navigate(tool.route)}
                  style={[
                    styles.toolRow,
                    idx < tools.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.divider,
                    },
                  ]}
                >
                  <View style={[styles.toolIcon, { backgroundColor: tool.bg }]}>
                    <Icon size={18} color={tool.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                      {tool.label}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
                      {tool.sub}
                    </Text>
                  </View>
                  <ChevronRight size={17} color={colors.textMuted} />
                </TouchableOpacity>
              );
            })}
          </Card>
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
        onClose={closePopup}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  toolIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
