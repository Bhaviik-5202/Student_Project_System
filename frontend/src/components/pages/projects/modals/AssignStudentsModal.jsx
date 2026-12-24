/**
 * AssignStudentsModal Component
 * Searchable active student selection modal using the shared StudentSelector UI.
 */
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import projectService from '../../../../services/projectService';
import StudentSelector from '../../../ui/StudentSelector';
import {
  Modal,
  PrimaryButton,
  SecondaryButton,
} from '../ui';

const AssignStudentsModal = ({ isOpen, onClose, project, onSuccess }) => {
  const [activeStudents, setActiveStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadActiveStudents = useCallback(async (query = '') => {
    try {
      setLoading(true);
      const data = await projectService.getActiveStudents(query);
      setActiveStudents(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Failed to load active students list');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !project) return;
    const initialMembers = (project.members || []).map((m) =>
      typeof m === 'object' ? m._id || m.id : m
    );
    const timer = setTimeout(() => {
      setSelectedIds(initialMembers);
      setSearch('');
      loadActiveStudents('');
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen, project, loadActiveStudents]);

  const toggleStudent = useCallback((id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!project) return;
    try {
      setSubmitting(true);
      const toastId = toast.loading('Updating team assignments...');
      await projectService.assignStudents(
        project._id || project.id,
        selectedIds
      );
      toast.success('Project team members updated successfully!', {
        id: toastId,
      });
      if (onSuccess) onSuccess();
      onClose();
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to update members');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title='Assign Student Team'
      subtitle={`Project: ${project?.title || ''} (${selectedIds.length} selected)`}
      icon={UserPlus}
      iconColor='bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400'
    >
      <form onSubmit={handleSubmit} className='p-4 sm:p-6 space-y-4'>
        <StudentSelector
          items={activeStudents}
          selectedIds={selectedIds}
          onToggle={toggleStudent}
          onClearAll={() => setSelectedIds([])}
          searchValue={search}
          onSearchChange={setSearch}
          loading={loading}
          placeholder='Search students by name, enrollment no, email, or dept...'
          emptyTitle='No Students Found'
          emptyMessage='No active students match your search criteria.'
          maxHeightClass='max-h-72'
        />

        <div className='flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-gray-100 pt-4 dark:border-slate-700'>
          <SecondaryButton
            type='button'
            onClick={onClose}
            className='w-full sm:w-auto justify-center'
          >
            Cancel
          </SecondaryButton>
          <PrimaryButton
            type='submit'
            disabled={submitting}
            className='w-full sm:w-auto justify-center !bg-gradient-to-r !from-indigo-600 !to-indigo-700 hover:!from-indigo-700 hover:!to-indigo-800'
          >
            {submitting ? 'Saving...' : 'Confirm Selection'}
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
};

export default AssignStudentsModal;
