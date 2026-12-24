import React, { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckSquare, Save, Square, Users } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { DatePickerField, parseISODate, toISODate } from '../../components/DatePickerField';
import {
  Button,
  Card,
  InputField,
  LoadingState,
  SearchBar,
  SelectPickerField,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { projectService } from '../../services/projectService';
import { ProjectDepartmentOption, User } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'ProjectForm'>;

const SEMESTER_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  label: `Semester ${n}`,
  value: `Semester ${n}`,
}));

const ACADEMIC_YEAR_OPTIONS = ['2024-25', '2025-26', '2026-27', '2027-28'].map((y) => ({
  label: y,
  value: y,
}));

const STATUS_OPTIONS = [
  { label: 'Planning', value: 'planning' },
  { label: 'Assigned', value: 'assigned' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Under Review', value: 'under_review' },
  { label: 'Completed', value: 'completed' },
];

function normalizeSemester(raw?: string): string {
  if (!raw) return 'Semester 7';
  const match = raw.match(/(\d)/);
  if (match) return `Semester ${match[1]}`;
  return SEMESTER_OPTIONS.some((s) => s.value === raw) ? raw : 'Semester 7';
}

export const ProjectFormScreen: React.FC<Props> = ({ route, navigation }) => {
  const editId = route.params?.id;
  const isEditing = Boolean(editId);
  const { colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [optionsHierarchy, setOptionsHierarchy] = useState<ProjectDepartmentOption[]>([]);
  const [facultyList, setFacultyList] = useState<User[]>([]);
  const [studentList, setStudentList] = useState<User[]>([]);
  const [studentSearch, setStudentSearch] = useState('');

  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [department, setDepartment] = useState('');
  const [category, setCategory] = useState('');
  const [projectType, setProjectType] = useState('');
  const [semester, setSemester] = useState('Semester 7');
  const [academicYear, setAcademicYear] = useState('2025-26');
  const [startDate, setStartDate] = useState(() => (isEditing ? '' : toISODate(new Date())));
  const [expectedCompletionDate, setExpectedCompletionDate] = useState('');
  const [description, setDescription] = useState('');
  const [objectives, setObjectives] = useState('');
  const [outcomes, setOutcomes] = useState('');
  const [technologiesText, setTechnologiesText] = useState('');
  const [guide, setGuide] = useState('');
  const [members, setMembers] = useState<string[]>([]);
  const [status, setStatus] = useState('assigned');
  const [githubUrl, setGithubUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (key: string) => {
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
        const [opts, faculty, students] = await Promise.all([
          projectService.getProjectOptions(),
          projectService.getActiveFaculty(''),
          projectService.getActiveStudents(''),
        ]);
        setOptionsHierarchy(opts);
        setFacultyList(faculty);
        setStudentList(students);

        if (isEditing && editId) {
          const p = await projectService.getProjectById(editId);
          setTitle(p.title || '');
          setCode(p.code || '');
          setDepartment(p.department || '');
          setCategory(p.category || '');
          setProjectType(p.projectType || '');
          setSemester(normalizeSemester(p.semester));
          setAcademicYear(p.academicYear || '2025-26');
          setStartDate(p.startDate ? toISODate(new Date(p.startDate)) : '');
          setExpectedCompletionDate(
            p.expectedCompletionDate ? toISODate(new Date(p.expectedCompletionDate)) : ''
          );
          setDescription(p.description || '');
          setObjectives(p.objectives || '');
          setOutcomes(p.outcomes || '');
          setTechnologiesText(Array.isArray(p.technologies) ? p.technologies.join(', ') : '');
          setGuide(
            p.guide && typeof p.guide === 'object'
              ? p.guide._id || p.guide.id || ''
              : (p.guide as string) || ''
          );
          setMembers(
            Array.isArray(p.members)
              ? p.members
                  .map((m) => (typeof m === 'object' ? m._id || m.id || '' : String(m)))
                  .filter(Boolean)
              : []
          );
          setStatus(p.status || 'assigned');
          setGithubUrl(p.githubUrl || '');
          setDemoUrl(p.demoUrl || '');
        }
      } catch (err) {
        setErrorMsg(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [editId, isEditing]);

  const departments = useMemo(
    () => optionsHierarchy.map((d) => ({ label: d.name, value: d.name })),
    [optionsHierarchy]
  );

  const categories = useMemo(() => {
    const dept = optionsHierarchy.find((d) => d.name === department);
    return (dept?.categories || []).map((c) => ({ label: c.name, value: c.name }));
  }, [optionsHierarchy, department]);

  const projectTypes = useMemo(() => {
    const dept = optionsHierarchy.find((d) => d.name === department);
    const cat = dept?.categories?.find((c) => c.name === category);
    return (cat?.projectTypes || []).map((t) => ({ label: t, value: t }));
  }, [optionsHierarchy, department, category]);

  const todayDate = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  const targetMinDate = useMemo(() => {
    const parsedStart = parseISODate(startDate);
    if (parsedStart && parsedStart >= todayDate) return parsedStart;
    return todayDate;
  }, [startDate, todayDate]);

  const parsedTechs = useMemo(
    () =>
      technologiesText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [technologiesText]
  );

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return studentList;
    return studentList.filter(
      (s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.enrollmentNumber || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.department || '').toLowerCase().includes(q)
    );
  }, [studentList, studentSearch]);

  const toggleMember = (sid: string) => {
    setMembers((prev) =>
      prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
    );
  };

  const validateAll = (): boolean => {
    const errs: Record<string, string> = {};
    const cleanTitle = title.trim();
    if (!cleanTitle) errs.title = 'Project title is required.';
    else if (cleanTitle.length < 3) errs.title = 'Title must be at least 3 characters.';
    else if (cleanTitle.length > 200) errs.title = 'Title cannot exceed 200 characters.';

    if (departments.length > 0 && !department) {
      errs.department = 'Please select a department.';
    }
    if (categories.length > 0 && !category) {
      errs.category = 'Please select a category.';
    }
    if (projectTypes.length > 0 && !projectType) {
      errs.projectType = 'Please select a project type.';
    }
    if (!semester) errs.semester = 'Please select a semester.';
    if (!academicYear) errs.academicYear = 'Please select an academic year.';

    const sDate = parseISODate(startDate);
    const eDate = parseISODate(expectedCompletionDate);
    if (!isEditing && startDate && sDate && sDate < todayDate) {
      errs.startDate = 'Start date cannot be in the past.';
    }
    if (expectedCompletionDate && eDate) {
      if (!isEditing && eDate < todayDate) {
        errs.expectedCompletionDate = 'Target date cannot be in the past.';
      } else if (sDate && eDate < sDate) {
        errs.expectedCompletionDate = 'Target date must be on or after the start date.';
      }
    }

    const cleanDesc = description.trim();
    if (!cleanDesc) errs.description = 'Project description is required.';
    else if (cleanDesc.length < 10) errs.description = 'Description must be at least 10 characters.';

    if (githubUrl.trim() && !VALIDATION_REGEX.URL.test(githubUrl.trim())) {
      errs.githubUrl = 'Enter a valid URL starting with http:// or https://';
    }
    if (demoUrl.trim() && !VALIDATION_REGEX.URL.test(demoUrl.trim())) {
      errs.demoUrl = 'Enter a valid URL starting with http:// or https://';
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setErrorMsg('Please fix the highlighted fields below.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setErrorMsg(null);
    if (!validateAll()) return;

    const payload = {
      title: title.trim(),
      code: code.trim() ? code.trim().toUpperCase() : undefined,
      department: department || undefined,
      category: category || undefined,
      projectType: projectType || undefined,
      semester,
      academicYear,
      startDate: startDate || undefined,
      expectedCompletionDate: expectedCompletionDate || undefined,
      description: description.trim(),
      objectives: objectives.trim() || undefined,
      outcomes: outcomes.trim() || undefined,
      technologies: parsedTechs,
      guide: guide || undefined,
      members,
      status: status as any,
      githubUrl: githubUrl.trim() || undefined,
      demoUrl: demoUrl.trim() || undefined,
    };

    setSubmitting(true);
    try {
      if (isEditing && editId) {
        await projectService.updateProject(editId, payload);
        Alert.alert('Updated', 'Project updated successfully.');
      } else {
        await projectService.createProject(payload);
        Alert.alert('Created', 'Project created successfully.');
      }
      navigation.goBack();
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title={isEditing ? 'Edit Project' : 'Create Project'}
        subtitle={isEditing ? 'Update details & schedule' : 'Verify all fields before saving'}
        showBack
        showBell={false}
      />
      {loading ? (
        <LoadingState message="Loading project form..." />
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
              label="Project Title"
              required
              value={title}
              onChangeText={(v) => {
                setTitle(v);
                clearFieldError('title');
              }}
              error={fieldErrors.title}
              maxLength={200}
              placeholder="e.g. AI Academic Assistant"
            />
            <InputField
              label="Project Code (Optional — auto-generated if blank)"
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
              placeholder="e.g. PRJ-2026-001"
            />
            <SelectPickerField
              label="Department"
              required={departments.length > 0}
              value={department}
              error={fieldErrors.department}
              onSelect={(v) => {
                setDepartment(v);
                setCategory('');
                setProjectType('');
                clearFieldError('department');
                clearFieldError('category');
                clearFieldError('projectType');
              }}
              options={departments}
            />
            <SelectPickerField
              label="Category"
              required={categories.length > 0}
              value={category}
              error={fieldErrors.category}
              onSelect={(v) => {
                setCategory(v);
                setProjectType('');
                clearFieldError('category');
                clearFieldError('projectType');
              }}
              options={categories}
              disabled={categories.length === 0}
              placeholder={categories.length ? 'Select Category' : 'Select Department first'}
            />
            <SelectPickerField
              label="Project Type"
              required={projectTypes.length > 0}
              value={projectType}
              error={fieldErrors.projectType}
              onSelect={(v) => {
                setProjectType(v);
                clearFieldError('projectType');
              }}
              options={projectTypes}
              disabled={projectTypes.length === 0}
              placeholder={projectTypes.length ? 'Select Type' : 'Select Category first'}
            />

            <View style={styles.row2}>
              <SelectPickerField
                label="Semester"
                required
                value={semester}
                error={fieldErrors.semester}
                onSelect={(v) => {
                  setSemester(v);
                  clearFieldError('semester');
                }}
                options={SEMESTER_OPTIONS}
                style={{ flex: 1 }}
              />
              <SelectPickerField
                label="Academic Year"
                required
                value={academicYear}
                error={fieldErrors.academicYear}
                onSelect={(v) => {
                  setAcademicYear(v);
                  clearFieldError('academicYear');
                }}
                options={ACADEMIC_YEAR_OPTIONS}
                style={{ flex: 1 }}
              />
            </View>

            <DatePickerField
              label="Start Date"
              value={startDate}
              onChange={(v) => {
                setStartDate(v);
                clearFieldError('startDate');
                const nextStart = parseISODate(v);
                const curEnd = parseISODate(expectedCompletionDate);
                if (nextStart && curEnd && curEnd < nextStart) {
                  setExpectedCompletionDate('');
                }
              }}
              minDate={isEditing ? new Date(2020, 0, 1) : todayDate}
              error={fieldErrors.startDate}
              placeholder="Select start date"
            />

            <DatePickerField
              label="Expected Completion Date"
              value={expectedCompletionDate}
              onChange={(v) => {
                setExpectedCompletionDate(v);
                clearFieldError('expectedCompletionDate');
              }}
              minDate={isEditing ? parseISODate(startDate) || new Date(2020, 0, 1) : targetMinDate}
              error={fieldErrors.expectedCompletionDate}
              placeholder="Select target completion date"
            />

            <SelectPickerField
              label="Faculty Guide"
              value={guide}
              onSelect={setGuide}
              placeholder="Optional — assign later"
              options={facultyList.map((f) => ({
                label: f.name,
                value: f._id || f.id || '',
                subtitle: f.department || f.email,
              }))}
            />
            <SelectPickerField
              label="Status"
              value={status}
              onSelect={setStatus}
              options={STATUS_OPTIONS}
            />
            <InputField
              label={`Technologies${parsedTechs.length ? ` (${parsedTechs.length})` : ''}`}
              value={technologiesText}
              onChangeText={setTechnologiesText}
              placeholder="React Native, Node.js, MongoDB"
            />
            <InputField
              label="Description"
              required
              value={description}
              onChangeText={(v) => {
                setDescription(v);
                clearFieldError('description');
              }}
              error={fieldErrors.description}
              placeholder="Describe scope and deliverables (min 10 chars)..."
              multiline
              style={{ minHeight: 84, textAlignVertical: 'top' }}
            />
            <InputField
              label="Objectives"
              value={objectives}
              onChangeText={setObjectives}
              placeholder="Key project goals (optional)..."
              multiline
              style={{ minHeight: 72, textAlignVertical: 'top' }}
            />
            <InputField
              label="Expected Outcomes"
              value={outcomes}
              onChangeText={setOutcomes}
              placeholder="Deliverables and measurable outcomes (optional)..."
              multiline
              style={{ minHeight: 72, textAlignVertical: 'top' }}
            />

            <View style={{ marginBottom: 14 }}>
              <View style={styles.memberHeaderRow}>
                <Users size={15} color={colors.primary} />
                <Text style={[styles.memberLabel, { color: colors.text }]}>
                  Assign Student Team ({members.length} selected)
                </Text>
              </View>
              <SearchBar
                value={studentSearch}
                onChangeText={setStudentSearch}
                placeholder="Search by name, enrollment no., email, dept..."
              />
              <View style={[styles.studentListBox, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                {filteredStudents.length === 0 ? (
                  <Text style={{ fontSize: 12.5, color: colors.textMuted, textAlign: 'center', padding: 14 }}>
                    No matching active students found.
                  </Text>
                ) : (
                  filteredStudents.slice(0, 20).map((s, idx) => {
                    const sid = s._id || s.id || '';
                    const selected = members.includes(sid);
                    return (
                      <View
                        key={sid}
                        style={[
                          styles.studentItem,
                          selected && { backgroundColor: colors.primarySoft },
                          idx < Math.min(filteredStudents.length, 20) - 1 && {
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: colors.divider,
                          },
                        ]}
                      >
                        <Text
                          onPress={() => toggleMember(sid)}
                          style={{ flex: 1, fontSize: 13, fontWeight: selected ? '700' : '500', color: colors.text }}
                          numberOfLines={2}
                        >
                          {s.name}
                          {s.enrollmentNumber ? ` • ${s.enrollmentNumber}` : ''}
                          {s.department ? ` (${s.department})` : ''}
                        </Text>
                        <Text onPress={() => toggleMember(sid)}>
                          {selected ? (
                            <CheckSquare size={18} color={colors.primary} />
                          ) : (
                            <Square size={18} color={colors.textMuted} />
                          )}
                        </Text>
                      </View>
                    );
                  })
                )}
              </View>
            </View>
            <InputField
              label="GitHub URL"
              value={githubUrl}
              onChangeText={(v) => {
                setGithubUrl(v);
                clearFieldError('githubUrl');
              }}
              error={fieldErrors.githubUrl}
              placeholder="https://github.com/..."
              autoCapitalize="none"
              keyboardType="url"
            />
            <InputField
              label="Live Demo URL"
              value={demoUrl}
              onChangeText={(v) => {
                setDemoUrl(v);
                clearFieldError('demoUrl');
              }}
              error={fieldErrors.demoUrl}
              placeholder="https://..."
              autoCapitalize="none"
              keyboardType="url"
            />

            <Button
              title={isEditing ? 'Update Project' : 'Create Project'}
              onPress={handleSubmit}
              loading={submitting}
              icon={<Save size={16} color="#ffffff" />}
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
  memberHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 },
  memberLabel: { fontSize: 12.5, fontWeight: '800' },
  studentListBox: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  studentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
