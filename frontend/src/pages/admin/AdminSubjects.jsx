import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { getSubjects, createSubject, deleteSubject, getClasses } from '../../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { toast } from 'sonner';
import { Plus, Trash2, Loader2, Search, BookOpen } from 'lucide-react';

const AdminSubjects = () => {
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [formData, setFormData] = useState({ name: '', class_id: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      const [subjectsRes, classesRes] = await Promise.all([
        getSubjects(),
        getClasses(),
      ]);
      setSubjects(subjectsRes.data);
      setClasses(classesRes.data);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.class_id) {
      toast.error('Please fill all fields');
      return;
    }
    setSubmitting(true);
    try {
      await createSubject(formData);
      toast.success('Subject created successfully');
      setShowCreateModal(false);
      setFormData({ name: '', class_id: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create subject');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await deleteSubject(selectedSubject.id);
      toast.success('Subject deleted successfully');
      setShowDeleteModal(false);
      setSelectedSubject(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete subject');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSubjects = subjects.filter(subj => {
    const matchesSearch = subj.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = classFilter === 'all' || subj.class_id === classFilter;
    return matchesSearch && matchesClass;
  });

  // Group subjects by class
  const subjectsByClass = filteredSubjects.reduce((acc, subj) => {
    const key = subj.class_name || 'Unknown';
    if (!acc[key]) acc[key] = [];
    acc[key].push(subj);
    return acc;
  }, {});

  const subjectColors = {
    'Mathematics': 'bg-[#B1A6FF]',
    'Science': 'bg-[#A7E4B3]',
    'English': 'bg-[#FFC857]',
    'History': 'bg-[#FF9B9B]',
    'Geography': 'bg-[#B1A6FF]',
    'Physics': 'bg-[#A7E4B3]',
    'Chemistry': 'bg-[#FFC857]',
    'Biology': 'bg-[#FF9B9B]',
  };

  const getSubjectColor = (name) => {
    return subjectColors[name] || 'bg-[#B1A6FF]';
  };

  return (
    <DashboardLayout title="Subject Management">
      <div data-testid="admin-subjects" className="space-y-6">
        {/* Actions Bar */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" strokeWidth={2.5} />
              <Input
                placeholder="Search subjects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 h-11 w-full sm:w-64 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                data-testid="search-subjects-input"
              />
            </div>
            {/* Class Filter */}
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="w-40 h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm" data-testid="class-filter">
                <SelectValue placeholder="Filter by class" />
              </SelectTrigger>
              <SelectContent className="border-2 border-[#121212] shadow-brutal max-h-60">
                <SelectItem value="all">All Classes</SelectItem>
                {classes.map(cls => (
                  <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={() => setShowCreateModal(true)}
            className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
            data-testid="create-subject-btn"
          >
            <Plus className="w-4 h-4 mr-2" strokeWidth={2.5} />
            Add Subject
          </Button>
        </div>

        {/* Subjects by Class */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(subjectsByClass)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([className, classSubjects]) => (
                <div key={className} className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-6">
                  <h2 className="text-xl font-heading font-bold text-[#121212] mb-4 flex items-center gap-2">
                    <span className="w-8 h-8 bg-[#FFC857] border-2 border-[#121212] rounded-lg flex items-center justify-center text-sm font-bold shadow-brutal-sm">
                      {className}
                    </span>
                    Class {className}
                    <span className="text-sm font-normal text-[#4B5563] ml-2">({classSubjects.length} subjects)</span>
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {classSubjects.map(subj => (
                      <div
                        key={subj.id}
                        className="group flex items-center justify-between p-4 bg-[#FDFBF7] border-2 border-[#121212] rounded-xl shadow-brutal-sm hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-10 h-10 ${getSubjectColor(subj.name)} border-2 border-[#121212] rounded-lg flex items-center justify-center shadow-brutal-sm`}>
                            <BookOpen className="w-5 h-5" strokeWidth={2.5} />
                          </span>
                          <span className="font-bold text-[#121212]">{subj.name}</span>
                        </div>
                        <button
                          onClick={() => { setSelectedSubject(subj); setShowDeleteModal(true); }}
                          className="opacity-0 group-hover:opacity-100 p-1.5 bg-[#FF9B9B] border-2 border-[#121212] rounded-lg shadow-brutal-sm transition-opacity"
                          data-testid={`delete-subject-${subj.id}`}
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={2.5} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            {Object.keys(subjectsByClass).length === 0 && (
              <div className="text-center py-12 text-[#4B5563]">
                No subjects found
              </div>
            )}
          </div>
        )}

        {/* Create Modal */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">Create New Subject</DialogTitle>
              <DialogDescription className="text-[#4B5563]">Add a new subject to a class</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Subject Name</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="e.g., Mathematics"
                  className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                  data-testid="subject-name-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Class</label>
                <Select value={formData.class_id} onValueChange={(v) => setFormData({...formData, class_id: v})}>
                  <SelectTrigger className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm" data-testid="subject-class-select">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent className="border-2 border-[#121212] shadow-brutal max-h-60">
                    {classes.map(cls => (
                      <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter className="gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)} className="border-2 border-[#121212] rounded-xl">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting} className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal" data-testid="submit-create-subject">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Modal */}
        <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
          <DialogContent className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">Delete Subject</DialogTitle>
              <DialogDescription className="text-[#4B5563]">
                Are you sure you want to delete <span className="font-bold">{selectedSubject?.name}</span> from Class {selectedSubject?.class_name}?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowDeleteModal(false)} className="border-2 border-[#121212] rounded-xl">
                Cancel
              </Button>
              <Button onClick={handleDelete} disabled={submitting} className="bg-[#FF9B9B] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal" data-testid="confirm-delete-subject">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default AdminSubjects;
