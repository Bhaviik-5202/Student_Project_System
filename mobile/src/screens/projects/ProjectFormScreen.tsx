import React, { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Save } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Button,
  Card,
  InputField,
  LoadingState,
  SelectPickerField,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { projectService } from '../../services/projectService';
import { ProjectDepartmentOption, User } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';

type Props = NativeStackScreenProps<any, 'ProjectForm'>;

export const ProjectFormScreen: React.FC<Props> = ({ route, navigation }) => {
  const editId = route.params?.id;
  const isEditing = Boolean(editId);
  const { colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [optionsHierarchy, setOptionsHierarchy] = useState<ProjectDepartmentOption[]>([]);
  const [facultyList, setFacultyList] = useState<User[]>([]);

  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [category, setCategory] = useState('');
  const [projectType, setProjectType] = useState('');
  const [semester, setSemester] = useState('Semester 7');
  const [academicYear, setAcademicYear] = useState('2025-26');
  const [description, setDescription] = useState('');
  const [objectives, setObjectives] = useState('');
  const [technologiesText, setTechnologiesText] = useState('');
  const [guide, setGuide] = useState('');
  const [status, setStatus] = useState('assigned');
  const [githubUrl, setGithubUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [opts, faculty] = await Promise.all([
          projectService.getProjectOptions(),
          projectService.getActiveFaculty(''),
        ]);
        setOptionsHierarchy(opts);
        setFacultyList(faculty);

        if (isEditing && editId) {
          const p = await projectService.getProjectById(editId);
          setTitle(p.title || '');
          setDepartment(p.department || '');
          setCategory(p.category || '');
          setProjectType(p.projectType || '');
          setSemester(p.semester || 'Semester 7');
          setAcademicYear(p.academicYear || '2025-26');
          setDescription(p.description || '');
          setObjectives(p.objectives || '');
          setTechnologiesText(Array.isArray(p.technologies) ? p.technologies.join(', ') : '');
          setGuide(
            p.guide && typeof p.guide === 'object'
              ? p.guide._id || p.guide.id || ''
              : (p.guide as string) || ''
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

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!title.trim()) {
      setErrorMsg('Project title is required.');
      return;
    }

    const payload = {
      title: title.trim(),
      department: department || undefined,
      category: category || undefined,
      projectType: projectType || undefined,
      semester,
      academicYear,
      description: description.trim() || undefined,
      objectives: objectives.trim() || undefined,
      technologies: technologiesText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      guide: guide || undefined,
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
        title={isEditing ? 'Edit Project' : 'New Project'}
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
              onChangeText={setTitle}
              placeholder="e.g. AI Academic Assistant"
            />
            <SelectPickerField
              label="Department"
              value={department}
              onSelect={(v) => {
                setDepartment(v);
                setCategory('');
                setProjectType('');
              }}
              options={departments}
            />
            <SelectPickerField
              label="Category"
              value={category}
              onSelect={(v) => {
                setCategory(v);
                setProjectType('');
              }}
              options={categories}
              disabled={categories.length === 0}
              placeholder={categories.length ? 'Select Category' : 'Select Department first'}
            />
            <SelectPickerField
              label="Project Type"
              value={projectType}
              onSelect={setProjectType}
              options={projectTypes}
              disabled={projectTypes.length === 0}
              placeholder={projectTypes.length ? 'Select Type' : 'Select Category first'}
            />
            <InputField
              label="Semester"
              value={semester}
              onChangeText={setSemester}
              placeholder="Semester 7"
            />
            <InputField
              label="Academic Year"
              value={academicYear}
              onChangeText={setAcademicYear}
              placeholder="2025-26"
            />
            <SelectPickerField
              label="Faculty Guide"
              value={guide}
              onSelect={setGuide}
              options={facultyList.map((f) => ({
                label: f.name,
                value: f._id || f.id || '',
                subtitle: f.department,
              }))}
            />
            <SelectPickerField
              label="Status"
              value={status}
              onSelect={setStatus}
              options={[
                { label: 'Planning', value: 'planning' },
                { label: 'Assigned', value: 'assigned' },
                { label: 'In Progress', value: 'in_progress' },
                { label: 'Under Review', value: 'under_review' },
                { label: 'Completed', value: 'completed' },
              ]}
            />
            <InputField
              label="Technologies (comma separated)"
              value={technologiesText}
              onChangeText={setTechnologiesText}
              placeholder="React Native, Node.js, MongoDB"
            />
            <InputField
              label="Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Describe scope and deliverables..."
              multiline
              style={{ minHeight: 84, textAlignVertical: 'top' }}
            />
            <InputField
              label="Objectives"
              value={objectives}
              onChangeText={setObjectives}
              placeholder="Key project goals..."
              multiline
              style={{ minHeight: 72, textAlignVertical: 'top' }}
            />
            <InputField
              label="GitHub URL"
              value={githubUrl}
              onChangeText={setGithubUrl}
              placeholder="https://github.com/..."
              autoCapitalize="none"
            />
            <InputField
              label="Live Demo URL"
              value={demoUrl}
              onChangeText={setDemoUrl}
              placeholder="https://..."
              autoCapitalize="none"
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
});
