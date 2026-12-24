import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bell, CheckSquare, Download, Mail, Send, Square } from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { StatusPopup, StatusPopupType } from '../../components/StatusPopup';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InputField,
  LoadingState,
  SearchBar,
  SectionHeader,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { adminService } from '../../services/adminService';
import { peopleService } from '../../services/peopleService';
import { User } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';

type BatchOp = 'email' | 'notification' | 'export';

const OPS: Array<{ id: BatchOp; label: string; Icon: React.ComponentType<{ size?: number; color?: string }> }> = [
  { id: 'notification', label: 'Notify', Icon: Bell },
  { id: 'email', label: 'Email', Icon: Mail },
  { id: 'export', label: 'Export CSV', Icon: Download },
];

function csvCell(val: unknown): string {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export const BatchOperationsScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();

  const [operation, setOperation] = useState<BatchOp>('notification');
  const [users, setUsers] = useState<User[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [popup, setPopup] = useState<{
    visible: boolean;
    type: StatusPopupType;
    title: string;
    message: string;
  }>({ visible: false, type: 'info', title: '', message: '' });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await peopleService.getAllUsers({ limit: 200 });
      setUsers(list);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q) ||
        (u.enrollmentNumber || '').toLowerCase().includes(q)
    );
  }, [users, search]);

  const visibleIds = useMemo(
    () => filtered.map((u) => u._id || u.id || '').filter(Boolean),
    [filtered]
  );

  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  const toggleUser = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      const removeSet = new Set(visibleIds);
      setSelectedIds((prev) => prev.filter((id) => !removeSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleSubmit = async () => {
    if (selectedIds.length === 0) {
      setPopup({
        visible: true,
        type: 'warning',
        title: 'No Recipients Selected',
        message: 'Select at least one account before running a batch operation.',
      });
      return;
    }
    if (operation !== 'export' && !message.trim()) {
      setPopup({
        visible: true,
        type: 'warning',
        title: 'Message Required',
        message: 'Enter a message to deliver to the selected accounts.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminService.executeBatchOperation({
        operation,
        selectedUsers: selectedIds,
        message: message.trim() || undefined,
      });

      if (operation === 'export') {
        const chosen = users.filter((u) => selectedIds.includes(u._id || u.id || ''));
        const rows = [
          ['Name', 'Email', 'Role', 'Department', 'Enrollment/ID', 'Status'].map(csvCell).join(','),
          ...chosen.map((u) =>
            [
              u.name,
              u.email,
              u.role,
              u.department || '',
              u.enrollmentNumber || u.facultyId || u.adminId || '',
              u.status || '',
            ]
              .map(csvCell)
              .join(',')
          ),
        ];
        await Share.share({ message: rows.join('\n'), title: 'SPS Selected Users CSV' });
      }

      setPopup({
        visible: true,
        type: 'success',
        title: 'Operation Complete',
        message:
          res.message ||
          `${operation} completed for ${selectedIds.length} account${selectedIds.length === 1 ? '' : 's'}.`,
      });
      setMessage('');
      setSelectedIds([]);
    } catch (err) {
      setPopup({
        visible: true,
        type: 'error',
        title: 'Operation Failed',
        message: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Batch Operations"
        subtitle={`${selectedIds.length} selected`}
      />
      {loading && users.length === 0 ? (
        <LoadingState message="Loading accounts..." />
      ) : error && users.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={loadUsers} />
        </View>
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          contentStyle={{ paddingBottom: Math.max(28, safe.bottom + 18) }}
        >
          <SectionHeader title="1. Choose Action" />
          <View style={styles.opRow}>
            {OPS.map(({ id, label, Icon }) => {
              const active = operation === id;
              return (
                <TouchableOpacity
                  key={id}
                  onPress={() => setOperation(id)}
                  style={[
                    styles.opCard,
                    {
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Icon size={18} color={active ? '#ffffff' : colors.primary} />
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '700',
                      color: active ? '#ffffff' : colors.text,
                    }}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {operation !== 'export' && (
            <Card style={{ marginBottom: 14 }}>
              <InputField
                label="Announcement / Message"
                required
                value={message}
                onChangeText={setMessage}
                placeholder="Write a clear message for the selected users..."
                multiline
                style={{ minHeight: 80, textAlignVertical: 'top' }}
              />
            </Card>
          )}

          <SectionHeader title={`2. Select Accounts (${selectedIds.length}/${users.length})`} />
          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name, email, role, or ID..."
          />

          <View style={styles.selBar}>
            <TouchableOpacity onPress={toggleAllVisible} style={styles.selBtn}>
              {allVisibleSelected ? (
                <CheckSquare size={17} color={colors.primary} />
              ) : (
                <Square size={17} color={colors.textMuted} />
              )}
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                {allVisibleSelected ? 'Deselect shown' : `Select shown (${filtered.length})`}
              </Text>
            </TouchableOpacity>
            {selectedIds.length > 0 && (
              <TouchableOpacity onPress={() => setSelectedIds([])}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.error }}>
                  Clear
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {filtered.length === 0 ? (
            <EmptyState title="No users found" message="Try a different search filter." />
          ) : (
            <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}>
              {filtered.map((u, idx) => {
                const uid = u._id || u.id || '';
                const checked = selectedIds.includes(uid);
                return (
                  <TouchableOpacity
                    key={uid}
                    onPress={() => toggleUser(uid)}
                    activeOpacity={0.72}
                    style={[
                      styles.userRow,
                      checked && { backgroundColor: colors.primarySoft },
                      idx < filtered.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.divider,
                      },
                    ]}
                  >
                    {checked ? (
                      <CheckSquare size={20} color={colors.primary} />
                    ) : (
                      <Square size={20} color={colors.textMuted} />
                    )}
                    <Avatar name={u.name} uri={u.avatar} size={36} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                        {u.name}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: colors.textMuted }} numberOfLines={1}>
                        {u.email}
                      </Text>
                    </View>
                    <Badge label={u.role} tone={u.role === 'admin' ? 'warning' : u.role === 'faculty' ? 'purple' : 'info'} />
                  </TouchableOpacity>
                );
              })}
            </Card>
          )}

          <Button
            title={
              operation === 'export'
                ? `Export ${selectedIds.length} Selected`
                : `Run ${operation === 'email' ? 'Email' : 'Notification'} (${selectedIds.length})`
            }
            onPress={handleSubmit}
            loading={submitting}
            icon={<Send size={16} color="#ffffff" />}
          />
        </ScreenContainer>
      )}

      <StatusPopup
        visible={popup.visible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        onClose={() => setPopup({ visible: false, type: 'info', title: '', message: '' })}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  opRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  opCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  selBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  selBtn: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
