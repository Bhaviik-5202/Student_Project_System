import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  Edit2,
  Eye,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { KeyboardModalSheet } from '../../components/KeyboardModalBackdrop';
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
  SelectPickerField,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { hasPermission } from '../../config/roles';
import { peopleService } from '../../services/peopleService';
import { StaffRecord, StudentRecord, User } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDate, getAdminId } from '../../utils/formatters';

interface ConfirmState {
  visible: boolean;
  type: StatusPopupType;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
}

const CLOSED_CONFIRM: ConfirmState = { visible: false, type: 'info', title: '', message: '' };

const SEMESTER_OPTS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  label: `Semester ${n}`,
  value: `Semester ${n}`,
}));

const STATUS_OPTS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

function getAdmissionYear(s: StudentRecord): string {
  const m = String(s.enrollmentNumber || '').match(/^(\d{2})[A-Z]/i);
  if (m) return `20${m[1]}`;
  const ay = String(s.academicYear || '').match(/^(\d{4})/);
  return ay ? ay[1] : '—';
}

/* ─── Students Directory ────────────────────────────────────────── */
export const StudentsListScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const navigation = useNavigation<any>();
  const canManage = hasPermission(user?.role, 'manage_students');

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'enrollment' | 'department'>('name');

  const [viewing, setViewing] = useState<StudentRecord | null>(null);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editSem, setEditSem] = useState('Semester 7');
  const [editStatus, setEditStatus] = useState('active');
  const [saving, setSaving] = useState(false);
  const [popup, setPopup] = useState<ConfirmState>(CLOSED_CONFIRM);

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

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load])
  );

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(students.map((s) => s.department).filter(Boolean))).sort()],
    [students]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = students.filter((s) => {
      if (deptFilter !== 'All' && s.department !== deptFilter) return false;
      if (statusFilter !== 'All' && String(s.status || 'active').toLowerCase() !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.enrollmentNumber || '').toLowerCase().includes(q) ||
        (s.department || '').toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'enrollment') return (a.enrollmentNumber || '').localeCompare(b.enrollmentNumber || '');
      if (sortBy === 'department') return (a.department || '').localeCompare(b.department || '');
      return a.name.localeCompare(b.name);
    });
  }, [students, search, deptFilter, statusFilter, sortBy]);

  const openEdit = (s: StudentRecord) => {
    setEditing(s);
    setEditName(s.name || '');
    setEditPhone(s.phone || '');
    setEditDept(s.department || '');
    setEditSem(s.semester || 'Semester 7');
    setEditStatus(String(s.status || 'active').toLowerCase() === 'inactive' ? 'inactive' : 'active');
  };

  const handleSaveEdit = async () => {
    if (!editing || !editName.trim()) return;
    setSaving(true);
    try {
      await peopleService.updateStudent(editing._id || editing.id || '', {
        name: editName.trim(),
        phone: editPhone.trim(),
        department: editDept.trim(),
        semester: editSem,
        status: editStatus,
      });
      setEditing(null);
      await load(true);
    } catch (err) {
      setPopup({ visible: true, type: 'error', title: 'Update Failed', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: StudentRecord) => {
    setPopup({
      visible: true,
      type: 'error',
      title: 'Delete Student?',
      message: `Permanently remove ${item.name} (${item.enrollmentNumber || item.email})?`,
      cancelLabel: 'Cancel',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        setPopup(CLOSED_CONFIRM);
        try {
          await peopleService.deleteStudent(item._id || item.id || '');
          await load(true);
        } catch (err) {
          setPopup({ visible: true, type: 'error', title: 'Delete Failed', message: getErrorMessage(err) });
        }
      },
    });
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Student List" subtitle={`${filtered.length} students`} />
      <View style={styles.searchPad}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search name, enrollment no., email..." />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {departments.slice(0, 6).map((d) => {
            const active = deptFilter === d;
            return (
              <TouchableOpacity
                key={d}
                onPress={() => setDeptFilter(d)}
                style={[styles.chip, { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#fff' : colors.textSecondary }}>{d}</Text>
              </TouchableOpacity>
            );
          })}
          {(['All', 'active', 'inactive'] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <TouchableOpacity
                key={`st-${st}`}
                onPress={() => setStatusFilter(st)}
                style={[styles.chip, { backgroundColor: active ? colors.indigo : colors.card, borderColor: active ? colors.indigo : colors.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#fff' : colors.textSecondary, textTransform: 'capitalize' }}>
                  {st === 'All' ? 'Any Status' : st}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <View style={styles.sortRow}>
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.textMuted }}>Sort by:</Text>
          {(['name', 'enrollment', 'department'] as const).map((k) => (
            <TouchableOpacity key={k} onPress={() => setSortBy(k)}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: sortBy === k ? colors.primary : colors.textMuted, textTransform: 'capitalize' }}>
                {k === 'enrollment' ? 'Enrollment' : k}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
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
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(96, safe.bottom + 84) }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[colors.primary]} />}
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
                <Badge label={`Adm: ${getAdmissionYear(item)}`} tone="purple" />
                {item.semester ? <Badge label={item.semester} tone="info" /> : null}
              </View>
              <View style={styles.actionRow}>
                <TouchableOpacity onPress={() => setViewing(item)} style={styles.actionBtn}>
                  <Eye size={14} color={colors.textSecondary} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>View</Text>
                </TouchableOpacity>
                {canManage && (
                  <>
                    <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                      <Edit2 size={14} color={colors.primary} />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
                      <Trash2 size={14} color={colors.error} />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.error }}>Delete</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No students found"
              message="Try adjusting your search or filters."
              actionLabel={canManage ? 'Add Student' : undefined}
              onAction={canManage ? () => navigation.navigate('AddStudent') : undefined}
            />
          }
        />
      )}

      {canManage && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('AddStudent')}
          style={[styles.fab, { backgroundColor: colors.primary, bottom: Math.max(18, safe.bottom + 14) }]}
          accessibilityLabel="Add student"
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.4} />
        </TouchableOpacity>
      )}

      {/* Student Details Modal */}
      <Modal visible={Boolean(viewing)} transparent animationType="slide" onRequestClose={() => setViewing(null)}>
        <KeyboardModalSheet onClose={() => setViewing(null)}>
          {viewing && (
            <View style={{ gap: 10 }}>
              <View style={styles.modalHeader}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>Student Details</Text>
                <TouchableOpacity onPress={() => setViewing(null)}><X size={20} color={colors.textMuted} /></TouchableOpacity>
              </View>
              <View style={styles.row}>
                <Avatar name={viewing.name} uri={viewing.avatar} size={52} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{viewing.name}</Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>{viewing.enrollmentNumber || 'Pending'}</Text>
                </View>
                <StatusBadge status={viewing.status} />
              </View>
              {[
                ['Email', viewing.email],
                ['Phone', viewing.phone || '—'],
                ['Department', viewing.department || '—'],
                ['Admission Year', getAdmissionYear(viewing)],
                ['Semester', viewing.semester || '—'],
                ['Academic Year', viewing.academicYear || '—'],
              ].map(([k, v]) => (
                <View key={k} style={[styles.detailRow, { borderBottomColor: colors.divider }]}>
                  <Text style={{ fontSize: 12.5, color: colors.textMuted, fontWeight: '600' }}>{k}</Text>
                  <Text style={{ fontSize: 13, color: colors.text, fontWeight: '700' }}>{v}</Text>
                </View>
              ))}
              {canManage && (
                <Button title="Edit Student" onPress={() => { const s = viewing; setViewing(null); openEdit(s); }} />
              )}
            </View>
          )}
        </KeyboardModalSheet>
      </Modal>

      {/* Edit Student Modal */}
      <Modal visible={Boolean(editing)} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <KeyboardModalSheet onClose={() => setEditing(null)}>
          <View style={styles.modalHeader}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>Edit Student</Text>
            <TouchableOpacity onPress={() => setEditing(null)}><X size={20} color={colors.textMuted} /></TouchableOpacity>
          </View>
          <InputField label="Full Name" required value={editName} onChangeText={setEditName} />
          <InputField label="Phone" value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" />
          <InputField label="Department" value={editDept} onChangeText={setEditDept} />
          <SelectPickerField label="Semester" value={editSem} onSelect={setEditSem} options={SEMESTER_OPTS} />
          <SelectPickerField label="Status" value={editStatus} onSelect={setEditStatus} options={STATUS_OPTS} />
          <Button title="Save Changes" onPress={handleSaveEdit} loading={saving} />
        </KeyboardModalSheet>
      </Modal>

      <StatusPopup
        visible={popup.visible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        confirmLabel={popup.confirmLabel}
        cancelLabel={popup.cancelLabel}
        onConfirm={popup.onConfirm}
        onClose={() => setPopup(CLOSED_CONFIRM)}
      />
    </ScreenContainer>
  );
};

/* ─── Staff / Faculty Directory ─────────────────────────────────── */
export const StaffListScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const navigation = useNavigation<any>();
  const canManage = hasPermission(user?.role, 'manage_staff');

  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'facultyId' | 'department'>('name');

  const [viewing, setViewing] = useState<StaffRecord | null>(null);
  const [editing, setEditing] = useState<StaffRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editDesig, setEditDesig] = useState('');
  const [editStatus, setEditStatus] = useState('active');
  const [saving, setSaving] = useState(false);
  const [popup, setPopup] = useState<ConfirmState>(CLOSED_CONFIRM);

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

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load])
  );

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(staff.map((s) => s.department || '').filter(Boolean))).sort()],
    [staff]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = staff.filter((s) => {
      if (deptFilter !== 'All' && s.department !== deptFilter) return false;
      if (statusFilter !== 'All' && String(s.status || 'active').toLowerCase() !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.facultyId || '').toLowerCase().includes(q) ||
        (s.department || '').toLowerCase().includes(q) ||
        (s.designation || '').toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'facultyId') return (a.facultyId || '').localeCompare(b.facultyId || '');
      if (sortBy === 'department') return (a.department || '').localeCompare(b.department || '');
      return a.name.localeCompare(b.name);
    });
  }, [staff, search, deptFilter, statusFilter, sortBy]);

  const openEdit = (s: StaffRecord) => {
    setEditing(s);
    setEditName(s.name || '');
    setEditPhone(s.phone || '');
    setEditDept(s.department || '');
    setEditDesig(s.designation || '');
    setEditStatus(String(s.status || 'active').toLowerCase() === 'inactive' ? 'inactive' : 'active');
  };

  const handleSaveEdit = async () => {
    if (!editing || !editName.trim()) return;
    setSaving(true);
    try {
      await peopleService.updateStaff(editing._id || editing.id || '', {
        name: editName.trim(),
        phone: editPhone.trim(),
        department: editDept.trim(),
        designation: editDesig.trim(),
        status: editStatus,
      });
      setEditing(null);
      await load(true);
    } catch (err) {
      setPopup({ visible: true, type: 'error', title: 'Update Failed', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStaff = (item: StaffRecord) => {
    setPopup({
      visible: true,
      type: 'error',
      title: 'Remove Faculty?',
      message: `Permanently remove ${item.name} (${item.facultyId || item.email})?`,
      cancelLabel: 'Cancel',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        setPopup(CLOSED_CONFIRM);
        try {
          await peopleService.deleteStaff(item._id || item.id || '');
          await load(true);
        } catch (err) {
          setPopup({ visible: true, type: 'error', title: 'Delete Failed', message: getErrorMessage(err) });
        }
      },
    });
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Staff List" subtitle={`${filtered.length} faculty members`} />
      <View style={styles.searchPad}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search name, faculty ID, designation..." />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {departments.slice(0, 6).map((d) => {
            const active = deptFilter === d;
            return (
              <TouchableOpacity
                key={d}
                onPress={() => setDeptFilter(d)}
                style={[styles.chip, { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#fff' : colors.textSecondary }}>{d}</Text>
              </TouchableOpacity>
            );
          })}
          {(['All', 'active', 'inactive'] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <TouchableOpacity
                key={`fst-${st}`}
                onPress={() => setStatusFilter(st)}
                style={[styles.chip, { backgroundColor: active ? colors.indigo : colors.card, borderColor: active ? colors.indigo : colors.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#fff' : colors.textSecondary, textTransform: 'capitalize' }}>
                  {st === 'All' ? 'Any Status' : st}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <View style={styles.sortRow}>
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.textMuted }}>Sort by:</Text>
          {([['name', 'Name'], ['facultyId', 'Faculty ID'], ['department', 'Department']] as const).map(([k, lbl]) => (
            <TouchableOpacity key={k} onPress={() => setSortBy(k)}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: sortBy === k ? colors.primary : colors.textMuted }}>
                {lbl}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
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
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(96, safe.bottom + 84) }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[colors.primary]} />}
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
              <View style={styles.actionRow}>
                <TouchableOpacity onPress={() => setViewing(item)} style={styles.actionBtn}>
                  <Eye size={14} color={colors.textSecondary} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>View</Text>
                </TouchableOpacity>
                {canManage && (
                  <>
                    <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                      <Edit2 size={14} color={colors.primary} />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteStaff(item)} style={styles.actionBtn}>
                      <Trash2 size={14} color={colors.error} />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.error }}>Delete</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No faculty records"
              message="Add faculty members to assign project guides."
              actionLabel={canManage ? 'Add Faculty Member' : undefined}
              onAction={canManage ? () => navigation.navigate('AddFaculty') : undefined}
            />
          }
        />
      )}

      {canManage && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('AddFaculty')}
          style={[styles.fab, { backgroundColor: colors.primary, bottom: Math.max(18, safe.bottom + 14) }]}
          accessibilityLabel="Add faculty member"
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.4} />
        </TouchableOpacity>
      )}

      <Modal visible={Boolean(viewing)} transparent animationType="slide" onRequestClose={() => setViewing(null)}>
        <KeyboardModalSheet onClose={() => setViewing(null)}>
          {viewing && (
            <View style={{ gap: 10 }}>
              <View style={styles.modalHeader}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>Faculty Details</Text>
                <TouchableOpacity onPress={() => setViewing(null)}><X size={20} color={colors.textMuted} /></TouchableOpacity>
              </View>
              <View style={styles.row}>
                <Avatar name={viewing.name} uri={viewing.avatar} size={52} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{viewing.name}</Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.purple }}>{viewing.facultyId || '—'}</Text>
                </View>
                <StatusBadge status={viewing.status} />
              </View>
              {[
                ['Email', viewing.email],
                ['Phone', viewing.phone || '—'],
                ['Department', viewing.department || '—'],
                ['Designation', viewing.designation || 'Faculty'],
                ['Qualification', viewing.qualification || '—'],
                ['Specialization', viewing.specialization || '—'],
                ['Joined', formatDate(viewing.joiningDate)],
              ].map(([k, v]) => (
                <View key={k} style={[styles.detailRow, { borderBottomColor: colors.divider }]}>
                  <Text style={{ fontSize: 12.5, color: colors.textMuted, fontWeight: '600' }}>{k}</Text>
                  <Text style={{ fontSize: 13, color: colors.text, fontWeight: '700' }}>{v}</Text>
                </View>
              ))}
              {canManage && (
                <Button title="Edit Faculty" onPress={() => { const st = viewing; setViewing(null); openEdit(st); }} />
              )}
            </View>
          )}
        </KeyboardModalSheet>
      </Modal>

      <Modal visible={Boolean(editing)} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <KeyboardModalSheet onClose={() => setEditing(null)}>
          <View style={styles.modalHeader}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>Edit Faculty</Text>
            <TouchableOpacity onPress={() => setEditing(null)}><X size={20} color={colors.textMuted} /></TouchableOpacity>
          </View>
          <InputField label="Full Name" required value={editName} onChangeText={setEditName} />
          <InputField label="Phone" value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" />
          <InputField label="Department" value={editDept} onChangeText={setEditDept} />
          <InputField label="Designation" value={editDesig} onChangeText={setEditDesig} />
          <SelectPickerField label="Status" value={editStatus} onSelect={setEditStatus} options={STATUS_OPTS} />
          <Button title="Save Changes" onPress={handleSaveEdit} loading={saving} />
        </KeyboardModalSheet>
      </Modal>

      <StatusPopup
        visible={popup.visible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        confirmLabel={popup.confirmLabel}
        cancelLabel={popup.cancelLabel}
        onConfirm={popup.onConfirm}
        onClose={() => setPopup(CLOSED_CONFIRM)}
      />
    </ScreenContainer>
  );
};

/* ─── Admin User Management ─────────────────────────────────────── */
export const UserManagementScreen: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleTab, setRoleTab] = useState<'all' | 'admin' | 'faculty' | 'student'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'faculty'>('student');
  const [department, setDepartment] = useState('Computer Engineering');
  const [semester, setSemester] = useState('Semester 7');
  const [academicYear, setAcademicYear] = useState('2025-26');
  const [saving, setSaving] = useState(false);

  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editStatus, setEditStatus] = useState<'active' | 'inactive'>('active');
  const [editDept, setEditDept] = useState('');
  const [popup, setPopup] = useState<ConfirmState>(CLOSED_CONFIRM);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await peopleService.getAllUsers({ limit: 150 });
      setUsers(list);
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

  const counts = useMemo(() => ({
    all: users.length,
    admin: users.filter((u) => u.role === 'admin').length,
    faculty: users.filter((u) => u.role === 'faculty').length,
    student: users.filter((u) => u.role === 'student').length,
  }), [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleTab !== 'all' && u.role !== roleTab) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleTab]);

  const handleCreate = async () => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      setPopup({ visible: true, type: 'warning', title: 'Validation', message: 'Name, valid email, and password (min 6 chars) are required.' });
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
        setPopup({ visible: true, type: 'error', title: 'Error', message: res.message || 'Could not create user.' });
      }
    } catch (err) {
      setPopup({ visible: true, type: 'error', title: 'Error', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEditUser = async () => {
    if (!editingUser) return;
    setSaving(true);
    try {
      await peopleService.updateUser(editingUser._id || editingUser.id || '', {
        status: editStatus,
        department: editDept.trim() || undefined,
      });
      setEditingUser(null);
      await load(true);
    } catch (err) {
      setPopup({ visible: true, type: 'error', title: 'Update Failed', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (u: User) => {
    const uid = u._id || u.id || '';
    const myId = currentUser?._id || currentUser?.id || '';
    if (u.role === 'admin' || (myId && uid === myId)) {
      setPopup({ visible: true, type: 'warning', title: 'Protected Account', message: 'Administrator and active accounts cannot be deleted here.' });
      return;
    }
    setPopup({
      visible: true,
      type: 'error',
      title: 'Delete User Account?',
      message: `Permanently delete ${u.name} (${u.email})? This cannot be undone.`,
      cancelLabel: 'Cancel',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        setPopup(CLOSED_CONFIRM);
        try {
          await peopleService.deleteUser(uid);
          await load(true);
        } catch (err) {
          setPopup({ visible: true, type: 'error', title: 'Delete Failed', message: getErrorMessage(err) });
        }
      },
    });
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="User Management" subtitle="Admin, Faculty & Student Roles" />
      <View style={styles.searchPad}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {([
            ['all', `All (${counts.all})`],
            ['admin', `Admin (${counts.admin})`],
            ['faculty', `Faculty (${counts.faculty})`],
            ['student', `Students (${counts.student})`],
          ] as const).map(([key, label]) => {
            const active = roleTab === key;
            return (
              <TouchableOpacity
                key={key}
                onPress={() => setRoleTab(key)}
                style={[styles.chip, { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : colors.textSecondary }}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search users by name or email..." />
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
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(96, safe.bottom + 84) }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[colors.primary]} />}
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
                  tone={item.role === 'admin' ? 'warning' : item.role === 'faculty' ? 'purple' : 'primary'}
                />
                {item.role === 'admin' ? (
                  <Badge label={`Admin ID: ${getAdminId(item)}`} tone="primary" />
                ) : (
                  <>
                    {item.department ? <Badge label={item.department} tone="neutral" /> : null}
                    {item.role === 'faculty' && item.facultyId ? <Badge label={item.facultyId} tone="purple" /> : null}
                    {item.role === 'student' && item.enrollmentNumber ? <Badge label={item.enrollmentNumber} tone="info" /> : null}
                  </>
                )}
              </View>
              {item.role !== 'admin' && (
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    onPress={() => {
                      setEditingUser(item);
                      setEditStatus(item.status === 'inactive' ? 'inactive' : 'active');
                      setEditDept(item.department || '');
                    }}
                    style={styles.actionBtn}
                  >
                    <Edit2 size={14} color={colors.primary} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>Manage</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
                    <Trash2 size={14} color={colors.error} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.error }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              )}
            </Card>
          )}
          ListEmptyComponent={<EmptyState title="No users found" message="No matching user accounts." />}
        />
      )}

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setModalOpen(true)}
        style={[styles.fab, { backgroundColor: colors.primary, bottom: Math.max(18, safe.bottom + 14) }]}
        accessibilityLabel="Create user account"
      >
        <Plus size={22} color="#ffffff" strokeWidth={2.4} />
      </TouchableOpacity>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <KeyboardModalSheet onClose={() => setModalOpen(false)}>
          <View style={styles.modalHeader}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>Create User Account</Text>
            <TouchableOpacity onPress={() => setModalOpen(false)}><X size={20} color={colors.textMuted} /></TouchableOpacity>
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
              <SelectPickerField label="Semester" value={semester} onSelect={setSemester} options={SEMESTER_OPTS} />
              <InputField label="Academic Year" value={academicYear} onChangeText={setAcademicYear} />
            </>
          )}
          <Button title="Create User" onPress={handleCreate} loading={saving} />
        </KeyboardModalSheet>
      </Modal>

      <Modal visible={Boolean(editingUser)} transparent animationType="slide" onRequestClose={() => setEditingUser(null)}>
        <KeyboardModalSheet onClose={() => setEditingUser(null)}>
          <View style={styles.modalHeader}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
              Manage {editingUser?.name}
            </Text>
            <TouchableOpacity onPress={() => setEditingUser(null)}><X size={20} color={colors.textMuted} /></TouchableOpacity>
          </View>
          <SelectPickerField
            label="Account Status"
            value={editStatus}
            onSelect={(v) => setEditStatus(v as 'active' | 'inactive')}
            options={STATUS_OPTS}
          />
          <InputField label="Department" value={editDept} onChangeText={setEditDept} />
          <Button title="Update Account" onPress={handleSaveEditUser} loading={saving} />
        </KeyboardModalSheet>
      </Modal>

      <StatusPopup
        visible={popup.visible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        confirmLabel={popup.confirmLabel}
        cancelLabel={popup.cancelLabel}
        onConfirm={popup.onConfirm}
        onClose={() => setPopup(CLOSED_CONFIRM)}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  searchPad: { paddingHorizontal: 14, paddingTop: 12, gap: 6 },
  filterRow: { gap: 7, paddingBottom: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  sortRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 2 },
  list: { padding: 14, paddingTop: 6, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actionRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 14, paddingTop: 4 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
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
