import { memo, useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { ChevronLeft, FolderKanban, Save } from 'lucide-react';
import api from '../../../utils/api';
import {
  PageHeader,
  Card,
  FormGroup,
  Input,
  Select,
  TextArea,
  PrimaryButton,
  SecondaryButton,
  LoadingState,
  SectionHeader,
} from './ui';

const BASE_CATEGORIES = [
  'Software Development',
  'Data Science',
  'Security & Networks',
  'Infrastructure',
  'Hardware & Systems',
  'Internal',
  'External',
  'Research',
  'Industry',
];

const ProjectArchitectureForm = memo(() => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(isEditing);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    duration: '',
    maxStudents: 3,
    category: 'Internal',
    status: 'Active',
  });

  useEffect(() => {
    if (!isEditing) return;
    const fetchArchitecture = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/projects/types/${id}`);
        const data = response?.data ?? response;
        if (data && (data._id || data.id || data.name)) {
          setFormData({
            name: data.name || '',
            description: data.description || '',
            duration: data.duration || '',
            maxStudents: data.maxStudents || 3,
            category: data.category || 'Internal',
            status: data.status || 'Active',
          });
        } else {
          toast.error('Project type not found');
          navigate('/project-types');
        }
      } catch {
        toast.error('Failed to load project type details');
        navigate('/project-types');
      } finally {
        setLoading(false);
      }
    };
    fetchArchitecture();
  }, [id, isEditing, navigate]);

  const categoryOptions = useMemo(() => {
    if (formData.category && !BASE_CATEGORIES.includes(formData.category)) {
      return [formData.category, ...BASE_CATEGORIES];
    }
    return BASE_CATEGORIES;
  }, [formData.category]);

  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'maxStudents' ? parseInt(value, 10) || 1 : value,
    }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const toastId = toast.loading(isEditing ? 'Updating...' : 'Creating...');

    try {
      const res = isEditing
        ? await api.put(`/projects/types/${id}`, formData)
        : await api.post('/projects/types', formData);

      if (
        res?.success ||
        res?.id ||
        res?._id ||
        (res?.data && (res.data.id || res.data._id))
      ) {
        toast.success(
          isEditing ? 'Project type updated' : 'Project type created',
          { id: toastId }
        );
        navigate('/project-types');
      } else {
        toast.error(res?.message || 'Operation failed', { id: toastId });
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Error occurred', {
        id: toastId,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState message='Loading configuration...' />;
  }

  return (
    <div className='space-y-4 md:space-y-6 pt-0 pb-6 animate-fade-in'>
      <PageHeader
        title={isEditing ? 'Edit Project Type' : 'New Project Type'}
        subtitle='Define the blueprint for project classification'
        icon={FolderKanban}
        actions={
          <SecondaryButton
            icon={ChevronLeft}
            onClick={() => navigate('/project-types')}
          >
            Back to Types
          </SecondaryButton>
        }
      />

      <form
        onSubmit={handleSubmit}
        className='grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3'
      >
        <div className='space-y-4 md:space-y-6 lg:col-span-2'>
          <Card className='space-y-4 !p-4 md:!p-6'>
            <SectionHeader title='General Information' />

            <FormGroup label='Architecture Name' required>
              <Input
                type='text'
                name='name'
                value={formData.name}
                onChange={handleInputChange}
                placeholder='e.g. Research Thesis'
                required
              />
            </FormGroup>

            <FormGroup label='Description' required>
              <TextArea
                name='description'
                value={formData.description}
                onChange={handleInputChange}
                rows={5}
                placeholder='Define scope, objectives, and guidelines...'
                required
              />
            </FormGroup>
          </Card>
        </div>

        <div className='space-y-4 md:space-y-6'>
          <Card className='space-y-4 !p-4 md:!p-6'>
            <SectionHeader title='Operational Data' />

            <FormGroup label='Category'>
              <Select
                name='category'
                value={formData.category}
                onChange={handleInputChange}
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
            </FormGroup>

            <FormGroup label='Timeline (Duration)' required>
              <Input
                type='text'
                name='duration'
                value={formData.duration}
                onChange={handleInputChange}
                placeholder='e.g. 2 Semesters'
                required
              />
            </FormGroup>

            <FormGroup label='Student Limit' required>
              <Input
                type='number'
                name='maxStudents'
                value={formData.maxStudents}
                onChange={handleInputChange}
                min='1'
                required
              />
            </FormGroup>

            {isEditing && (
              <FormGroup label='Status'>
                <Select
                  name='status'
                  value={formData.status}
                  onChange={handleInputChange}
                >
                  <option value='Active'>Active</option>
                  <option value='Inactive'>Inactive</option>
                </Select>
              </FormGroup>
            )}

            <PrimaryButton
              type='submit'
              disabled={isSubmitting}
              icon={Save}
              className='w-full !py-3.5 mt-2'
            >
              {isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Update Project Type'
                  : 'Create Project Type'}
            </PrimaryButton>
          </Card>
        </div>
      </form>
    </div>
  );
});

ProjectArchitectureForm.displayName = 'ProjectArchitectureForm';
export default ProjectArchitectureForm;
