import React, { useState, useEffect, useMemo } from 'react';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { getClasses, createClass, deleteClass } from '../../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../../components/ui/dialog';
import { Button } from '../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { toast } from 'sonner';
import { Plus, Trash2, Loader2, GraduationCap } from 'lucide-react';

const AdminClasses = () => {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [formData, setFormData] = useState({ grade: '7', section: 'A' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchClasses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchClasses = async () => {
    try {
      const response = await getClasses();
      setClasses(response.data);
    } catch (err) {
      toast.error('Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createClass({
        grade: parseInt(formData.grade),
        section: formData.section,
      });
      toast.success('Class created successfully');
      setShowCreateModal(false);
      setFormData({ grade: '7', section: 'A' });
      fetchClasses();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create class');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await deleteClass(selectedClass.id);
      toast.success('Class deleted successfully');
      setShowDeleteModal(false);
      setSelectedClass(null);
      fetchClasses();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete class');
    } finally {
      setSubmitting(false);
    }
  };

  // Memoize classes grouped by grade
  const classesByGrade = useMemo(() => {
    return classes.reduce((acc, cls) => {
      if (!acc[cls.grade]) acc[cls.grade] = [];
      acc[cls.grade].push(cls);
      return acc;
    }, {});
  }, [classes]);

  // Memoize sorted classes per grade
  const getSortedClassesForGrade = useMemo(() => {
    const sorted = {};
    Object.keys(classesByGrade).forEach(grade => {
      sorted[grade] = [...(classesByGrade[grade] || [])].sort((a, b) => a.section.localeCompare(b.section));
    });
    return sorted;
  }, [classesByGrade]);

  const gradeColors = {
    7: 'bg-[#FF9B9B]',
    8: 'bg-[#FFC857]',
    9: 'bg-[#A7E4B3]',
    10: 'bg-[#B1A6FF]',
    11: 'bg-[#FF9B9B]',
    12: 'bg-[#FFC857]',
  };

  return (
    <DashboardLayout title="Class Management">
      <div data-testid="admin-classes" className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <p className="text-[#4B5563] font-medium">
            Total Classes: <span className="font-bold text-[#121212]">{classes.length}</span>
          </p>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
            data-testid="create-class-btn"
          >
            <Plus className="w-4 h-4 mr-2" strokeWidth={2.5} />
            Add Class
          </Button>
        </div>

        {/* Classes Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
          </div>
        ) : (
          <div className="space-y-8">
            {[7, 8, 9, 10, 11, 12].map(grade => (
              <div key={grade}>
                <h2 className="text-xl font-heading font-bold text-[#121212] mb-4 flex items-center gap-2">
                  <span className={`w-8 h-8 ${gradeColors[grade]} border-2 border-[#121212] rounded-lg flex items-center justify-center text-sm font-bold shadow-brutal-sm`}>
                    {grade}
                  </span>
                  Grade {grade}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                  {(getSortedClassesForGrade[grade] || []).map(cls => (
                      <div
                        key={cls.id}
                        className="group bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-4 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className={`w-10 h-10 ${gradeColors[grade]} border-2 border-[#121212] rounded-lg flex items-center justify-center font-bold text-lg shadow-brutal-sm`}>
                            {cls.section}
                          </span>
                          <button
                            onClick={() => { setSelectedClass(cls); setShowDeleteModal(true); }}
                            className="opacity-0 group-hover:opacity-100 p-1.5 bg-[#FF9B9B] border-2 border-[#121212] rounded-lg shadow-brutal-sm transition-opacity"
                            data-testid={`delete-class-${cls.id}`}
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={2.5} />
                          </button>
                        </div>
                        <p className="font-bold text-[#121212]">{cls.name}</p>
                      </div>
                    ))}
                  {(!classesByGrade[grade] || classesByGrade[grade].length === 0) && (
                    <div className="col-span-full text-center py-8 text-[#9CA3AF] font-medium">
                      No classes for Grade {grade}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Modal */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">Create New Class</DialogTitle>
              <DialogDescription className="text-[#4B5563]">Add a new class to the school</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Grade</label>
                <Select value={formData.grade} onValueChange={(v) => setFormData({...formData, grade: v})}>
                  <SelectTrigger className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm" data-testid="class-grade-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-2 border-[#121212] shadow-brutal">
                    {[7, 8, 9, 10, 11, 12].map(g => (
                      <SelectItem key={g} value={String(g)}>Grade {g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Section</label>
                <Select value={formData.section} onValueChange={(v) => setFormData({...formData, section: v})}>
                  <SelectTrigger className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm" data-testid="class-section-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-2 border-[#121212] shadow-brutal">
                    {'ABCDEFGH'.split('').map(s => (
                      <SelectItem key={s} value={s}>Section {s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter className="gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)} className="border-2 border-[#121212] rounded-xl">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting} className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal" data-testid="submit-create-class">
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
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">Delete Class</DialogTitle>
              <DialogDescription className="text-[#4B5563]">
                Are you sure you want to delete <span className="font-bold">{selectedClass?.name}</span>? This will affect all students and subjects in this class.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowDeleteModal(false)} className="border-2 border-[#121212] rounded-xl">
                Cancel
              </Button>
              <Button onClick={handleDelete} disabled={submitting} className="bg-[#FF9B9B] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal" data-testid="confirm-delete-class">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default AdminClasses;
