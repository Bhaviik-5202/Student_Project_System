import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { GraduationCap, Plus, Shield, Trash2, Users, X } from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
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
  SelectPickerField,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { hasPermission } from '../../config/roles';
import { peopleService } from '../../services/peopleService';
import { StaffRecord, StudentRecord, User } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { getAdminId } from '../../utils/formatters';

/* ─── Students Directory ────────────────────────────────────────── */
export const StudentsListScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const canDelete = hasPermission(user?.role, 'manage_students');

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await peopleService.getAllStudents();
      setStudents(list);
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.enrollmentNumber || '').toLowerCase().includes(q) ||
        (s.department || '').toLowerCase().includes(q)
    );
  }, [students, search]);

  const handleDelete = (item: StudentRecord) => {
    Alert.alert('Delete Student', `Remove ${item.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await peopleService.deleteStudent(item._id || item.id || '');
            await load(true);
          } catch (err) {
            Alert.alert('Error', getErrorMessage(err));
          }
        },
      },
    ]);
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Students Directory" subtitle={`${filtered.length} students`} showBack />
      <View style={styles.searchPad}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search name, enrollment no., department..." />
      </View>
      {loading && students.length === 0 ? (
        <LoadingState message="Loading students..." />
      ) : error && students.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[colors.primary]} />
          }
          renderItem={({ item }) => (
            <Card style={{ gap: 8 }}>
              <View style={styles.row}>
                <Avatar name={item.name} uri={item.avatar} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>{item.name}</Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>{item.email}</Text>
                </View>
                <StatusBadge status={item.status} />
              </View>
              <View style={styles.badgeRow}>
                <Badge label={item.enrollmentNumber || 'N/A'} tone="primary" />
                <Badge label={item.department} tone="neutral" />
                {item.semester ? <Badge label={item.semester} tone="info" /> : null}
                {item.academicYear ? <Badge label={item.academicYear} tone="purple" /> : null}
              </View>
              {canDelete && (
                <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteLink}>
                  <Trash2 size={14} color={colors.error} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.error }}>Delete</Text>
                </TouchableOpacity>
              )}
            </Card>
          )}
          ListEmptyComponent={<EmptyState title="No students found" message="Try a different search." />}
        />
      )}
    </ScreenContainer>
  );
};

/* ─── Staff / Faculty Directory ─────────────────────────────────── */
export const StaffListScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const canManage = hasPermission(user?.role, 'manage_staff');

  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Computer Engineering');
  const [designation, setDesignation] = useState('Assistant Professor');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await peopleService.getAllStaff();
      setStaff(list);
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.department || '').toLowerCase().includes(q)
    );
  }, [staff, search]);

  const handleCreate = async () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert('Validation', 'Name and email are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await peopleService.createStaff({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        department: department.trim(),
        designation: designation.trim(),
        role: 'faculty',
      });
      if (res.success) {
        setModalOpen(false);
        setName('');
        setEmail('');
        await load(true);
      } else {
        Alert.alert('Error', res.message || 'Failed to add staff.');
      }
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Staff & Faculty"
        subtitle={`${filtered.length} members`}
        showBack
      />
      <View style={styles.searchPad}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search faculty name or department..." />
      </View>
      {loading && staff.length === 0 ? (
        <LoadingState message="Loading faculty..." />
      ) : error && staff.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[colors.primary]} />
          }
          renderItem={({ item }) => (
            <Card style={{ gap: 8 }}>
              <View style={styles.row}>
                <Avatar name={item.name} uri={item.avatar} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>{item.name}</Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>{item.email}</Text>
                </View>
                <StatusBadge status={item.status} />
              </View>
              <View style={styles.badgeRow}>
                {item.facultyId ? <Badge label={item.facultyId} tone="primary" /> : null}
                <Badge label={item.designation || 'Faculty'} tone="purple" />
                {item.department ? <Badge label={item.department} tone="neutral" /> : null}
              </View>
            </Card>
          )}
          ListEmptyComponent={<EmptyState title="No faculty records" message="Add faculty members to assign project guides." />}
        />
      )}

      {canManage && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setModalOpen(true)}
          style={[styles.fab, { backgroundColor: colors.primary, bottom: Math.max(16, safe.bottom + 12) }]}
          accessibilityLabel="Add faculty member"
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.4} />
        </TouchableOpacity>
      )}

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setModalOpen(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: Math.max(24, safe.bottom + 14) }]} onPress={() => {}}>
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={styles.modalHeader}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>Add Faculty Member</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField label="Full Name" required value={name} onChangeText={setName} />
            <InputField label="Email" required value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <InputField label="Department" value={department} onChangeText={setDepartment} />
            <InputField label="Designation" value={designation} onChangeText={setDesignation} />
            <Button title="Create Staff" onPress={handleCreate} loading={saving} />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
};

/* ─── Admin User Management ─────────────────────────────────────── */
export const UserManagementScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'faculty'>('student');
  const [department, setDepartment] = useState('Computer Engineering');
  const [semester, setSemester] = useState('Semester 7');
  const [academicYear, setAcademicYear] = useState('2025-26');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await peopleService.getAllUsers({ limit: 50 });
      setUsers(list);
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleCreate = async () => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      Alert.alert('Validation', 'Name, valid email, and password (min 6 chars) are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await peopleService.createUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        department,
        semester: role === 'student' ? semester : undefined,
        academicYear: role === 'student' ? academicYear : undefined,
      });
      if (res.success) {
        setModalOpen(false);
        setName('');
        setEmail('');
        setPassword('');
        await load(true);
      } else {
        Alert.alert('Error', res.message || 'Could not create user.');
      }
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (u: User) => {
    if (u.role === 'admin') {
      Alert.alert('Protected', 'Super Admin account cannot be deleted.');
      return;
    }
    Alert.alert('Delete User', `Delete ${u.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await peopleService.deleteUser(u._id || u.id || '');
            await load(true);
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
        title="User Management"
        subtitle="Admin Account Controls"
        showBack
      />
      <View style={styles.searchPad}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search users by name, email, role..." />
      </View>
      {loading && users.length === 0 ? (
        <LoadingState message="Loading users..." />
      ) : error && users.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[colors.primary]} />
          }
          renderItem={({ item }) => (
            <Card style={{ gap: 8 }}>
              <View style={styles.row}>
                <Avatar name={item.name} uri={item.avatar} role={item.role} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>{item.name}</Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>{item.email}</Text>
                </View>
                <StatusBadge status={item.status} />
              </View>
              <View style={styles.badgeRow}>
                <Badge
                  label={item.role.toUpperCase()}
                  tone={item.role === 'admin' ? 'error' : item.role === 'faculty' ? 'purple' : 'primary'}
                />
                {item.role === 'admin' ? (
                  <Badge label={`Admin ID: ${getAdminId(item)}`} tone="primary" />
                ) : (
                  <>
                    {item.department ? <Badge label={item.department} tone="neutral" /> : null}
                    {item.role === 'faculty' && item.facultyId ? (
                      <Badge label={item.facultyId} tone="purple" />
                    ) : null}
                    {item.role === 'student' && item.semester ? (
                      <Badge label={`${item.semester} • ${item.academicYear || ''}`} tone="info" />
                    ) : null}
                  </>
                )}
              </View>
              {item.role !== 'admin' && (
                <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteLink}>
                  <Trash2 size={14} color={colors.error} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.error }}>Delete Account</Text>
                </TouchableOpacity>
              )}
            </Card>
          )}
          ListEmptyComponent={<EmptyState title="No users found" message="No matching user accounts." />}
        />
      )}

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setModalOpen(true)}
        style={[styles.fab, { backgroundColor: colors.primary, bottom: Math.max(16, safe.bottom + 12) }]}
        accessibilityLabel="Create user account"
      >
        <Plus size={22} color="#ffffff" strokeWidth={2.4} />
      </TouchableOpacity>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setModalOpen(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: Math.max(24, safe.bottom + 14) }]} onPress={() => {}}>
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={styles.modalHeader}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>Create User Account</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField label="Full Name" required value={name} onChangeText={setName} />
            <InputField label="Email" required value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <InputField label="Password" required value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
            <SelectPickerField
              label="Role"
              value={role}
              onSelect={(v) => setRole(v as 'student' | 'faculty')}
              options={[
                { label: 'Student', value: 'student' },
                { label: 'Faculty Guide', value: 'faculty' },
              ]}
            />
            <InputField label="Department" value={department} onChangeText={setDepartment} />
            {role === 'student' && (
              <>
                <InputField label="Semester" value={semester} onChangeText={setSemester} />
                <InputField label="Academic Year" value={academicYear} onChangeText={setAcademicYear} />
              </>
            )}
            <Button title="Create User" onPress={handleCreate} loading={saving} />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  searchPad: { paddingHorizontal: 14, paddingTop: 12 },
  list: { padding: 14, paddingTop: 4, gap: 10, paddingBottom: 88 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  deleteLink: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 10 },
  dragHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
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
