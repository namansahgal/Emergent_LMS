import React, { useState, useEffect, useMemo, useCallback } from 'react';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { getUsers, createUser, updateUser, deleteUser, bulkImportUsers, getClasses, getSubjects, assignTeacherSubject, getTeacherSubjects, removeTeacherSubject } from '../../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Upload, Loader2, Search, UserPlus, BookOpen, X } from 'lucide-react';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [teacherSubjects, setTeacherSubjects] = useState([]);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    class_id: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      const [usersRes, classesRes, subjectsRes] = await Promise.all([
        getUsers(),
        getClasses(),
        getSubjects(),
      ]);
      setUsers(usersRes.data);
      setClasses(classesRes.data);
      setSubjects(subjectsRes.data);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      toast.error('Please fill all required fields');
      return;
    }
    setSubmitting(true);
    try {
      await createUser(formData);
      toast.success('User created successfully');
      setShowCreateModal(false);
      resetForm();
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const updateData = { ...formData };
      if (!updateData.password) delete updateData.password;
      await updateUser(selectedUser.id, updateData);
      toast.success('User updated successfully');
      setShowEditModal(false);
      resetForm();
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await deleteUser(selectedUser.id);
      toast.success('User deleted successfully');
      setShowDeleteModal(false);
      setSelectedUser(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setSubmitting(true);
    try {
      const result = await bulkImportUsers(file);
      toast.success(`Imported ${result.data.created} users`);
      if (result.data.errors?.length > 0) {
        result.data.errors.forEach(err => toast.warning(err));
      }
      setShowImportModal(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to import users');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      class_id: user.class_id || '',
    });
    setShowEditModal(true);
  };

  const openAssignModal = async (user) => {
    setSelectedUser(user);
    try {
      const res = await getTeacherSubjects(user.id);
      setTeacherSubjects(res.data);
    } catch (err) {
      setTeacherSubjects([]);
    }
    setShowAssignModal(true);
  };

  const handleAssignSubject = async (subjectId) => {
    try {
      await assignTeacherSubject({ teacher_id: selectedUser.id, subject_id: subjectId });
      toast.success('Subject assigned');
      const res = await getTeacherSubjects(selectedUser.id);
      setTeacherSubjects(res.data);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to assign');
    }
  };

  const handleRemoveSubject = async (subjectId) => {
    try {
      await removeTeacherSubject(selectedUser.id, subjectId);
      toast.success('Subject removed');
      const res = await getTeacherSubjects(selectedUser.id);
      setTeacherSubjects(res.data);
    } catch (err) {
      toast.error('Failed to remove');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', email: '', password: '', role: 'student', class_id: '' });
    setSelectedUser(null);
  };

  // Memoize filtered users to avoid recalculation on every render
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           user.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, searchTerm, roleFilter]);

  // Memoize class lookup map
  const classMap = useMemo(() => {
    return classes.reduce((acc, cls) => {
      acc[cls.id] = cls.name;
      return acc;
    }, {});
  }, [classes]);

  const getClassName = useCallback((classId) => {
    return classMap[classId] || '-';
  }, [classMap]);

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'admin': return 'bg-[#FF9B9B]';
      case 'head_teacher': return 'bg-[#B1A6FF]';
      case 'teacher': return 'bg-[#A7E4B3]';
      case 'student': return 'bg-[#FFC857]';
      default: return 'bg-gray-200';
    }
  };

  return (
    <DashboardLayout title="User Management">
      <div data-testid="admin-users" className="space-y-6">
        {/* Actions Bar */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" strokeWidth={2.5} />
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 h-11 w-full sm:w-64 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                data-testid="search-users-input"
              />
            </div>
            {/* Role Filter */}
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-40 h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm" data-testid="role-filter">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent className="border-2 border-[#121212] shadow-brutal">
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="head_teacher">Head Teacher</SelectItem>
                <SelectItem value="teacher">Teacher</SelectItem>
                <SelectItem value="student">Student</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => setShowImportModal(true)}
              className="bg-white text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
              data-testid="import-users-btn"
            >
              <Upload className="w-4 h-4 mr-2" strokeWidth={2.5} />
              Import CSV
            </Button>
            <Button
              onClick={() => { resetForm(); setShowCreateModal(true); }}
              className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
              data-testid="create-user-btn"
            >
              <UserPlus className="w-4 h-4 mr-2" strokeWidth={2.5} />
              Add User
            </Button>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full" data-testid="users-table">
                <thead>
                  <tr className="bg-[#B1A6FF]">
                    <th className="px-6 py-4 text-left text-sm font-bold uppercase tracking-wider text-[#121212] border-b-2 border-[#121212]">Name</th>
                    <th className="px-6 py-4 text-left text-sm font-bold uppercase tracking-wider text-[#121212] border-b-2 border-[#121212]">Email</th>
                    <th className="px-6 py-4 text-left text-sm font-bold uppercase tracking-wider text-[#121212] border-b-2 border-[#121212]">Role</th>
                    <th className="px-6 py-4 text-left text-sm font-bold uppercase tracking-wider text-[#121212] border-b-2 border-[#121212]">Class</th>
                    <th className="px-6 py-4 text-right text-sm font-bold uppercase tracking-wider text-[#121212] border-b-2 border-[#121212]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user, index) => (
                    <tr key={user.id} className={index % 2 === 0 ? 'bg-white' : 'bg-[#FDFBF7]'}>
                      <td className="px-6 py-4 font-bold text-[#121212]">{user.name}</td>
                      <td className="px-6 py-4 text-[#4B5563]">{user.email}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-block px-3 py-1 ${getRoleBadgeColor(user.role)} text-[#121212] text-xs font-bold rounded-full border-2 border-[#121212] shadow-brutal-sm uppercase`}>
                          {user.role.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[#4B5563] font-medium">{getClassName(user.class_id)}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          {(user.role === 'teacher' || user.role === 'head_teacher') && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openAssignModal(user)}
                              className="h-9 px-3 bg-[#A7E4B3] border-2 border-[#121212] rounded-lg shadow-brutal-sm hover:-translate-x-[1px] hover:-translate-y-[1px] transition-all"
                              data-testid={`assign-subjects-${user.id}`}
                            >
                              <BookOpen className="w-4 h-4" strokeWidth={2.5} />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditModal(user)}
                            className="h-9 px-3 bg-[#FFC857] border-2 border-[#121212] rounded-lg shadow-brutal-sm hover:-translate-x-[1px] hover:-translate-y-[1px] transition-all"
                            data-testid={`edit-user-${user.id}`}
                          >
                            <Pencil className="w-4 h-4" strokeWidth={2.5} />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => { setSelectedUser(user); setShowDeleteModal(true); }}
                            className="h-9 px-3 bg-[#FF9B9B] border-2 border-[#121212] rounded-lg shadow-brutal-sm hover:-translate-x-[1px] hover:-translate-y-[1px] transition-all"
                            data-testid={`delete-user-${user.id}`}
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={2.5} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredUsers.length === 0 && (
                <div className="text-center py-12 text-[#4B5563]">
                  No users found
                </div>
              )}
            </div>
          )}
        </div>

        {/* Create User Modal */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">Create New User</DialogTitle>
              <DialogDescription className="text-[#4B5563]">Add a new user to the system</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Name</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                  data-testid="user-name-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Email</label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                  data-testid="user-email-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Password</label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                  data-testid="user-password-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Role</label>
                <Select value={formData.role} onValueChange={(v) => setFormData({...formData, role: v})}>
                  <SelectTrigger className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm" data-testid="user-role-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-2 border-[#121212] shadow-brutal">
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="head_teacher">Head Teacher</SelectItem>
                    <SelectItem value="teacher">Teacher</SelectItem>
                    <SelectItem value="student">Student</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Class (for students/head teachers)</label>
                <Select value={formData.class_id} onValueChange={(v) => setFormData({...formData, class_id: v})}>
                  <SelectTrigger className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm" data-testid="user-class-select">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent className="border-2 border-[#121212] shadow-brutal max-h-60">
                    <SelectItem value="">None</SelectItem>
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
                <Button type="submit" disabled={submitting} className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal" data-testid="submit-create-user">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit User Modal */}
        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
          <DialogContent className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">Edit User</DialogTitle>
              <DialogDescription className="text-[#4B5563]">Update user information</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Name</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Email</label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">New Password (leave blank to keep)</label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Role</label>
                <Select value={formData.role} onValueChange={(v) => setFormData({...formData, role: v})}>
                  <SelectTrigger className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-2 border-[#121212] shadow-brutal">
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="head_teacher">Head Teacher</SelectItem>
                    <SelectItem value="teacher">Teacher</SelectItem>
                    <SelectItem value="student">Student</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Class</label>
                <Select value={formData.class_id} onValueChange={(v) => setFormData({...formData, class_id: v})}>
                  <SelectTrigger className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent className="border-2 border-[#121212] shadow-brutal max-h-60">
                    <SelectItem value="">None</SelectItem>
                    {classes.map(cls => (
                      <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter className="gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowEditModal(false)} className="border-2 border-[#121212] rounded-xl">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting} className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal" data-testid="submit-edit-user">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Modal */}
        <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
          <DialogContent className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">Delete User</DialogTitle>
              <DialogDescription className="text-[#4B5563]">
                Are you sure you want to delete <span className="font-bold">{selectedUser?.name}</span>? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowDeleteModal(false)} className="border-2 border-[#121212] rounded-xl">
                Cancel
              </Button>
              <Button onClick={handleDelete} disabled={submitting} className="bg-[#FF9B9B] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal" data-testid="confirm-delete-user">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Import CSV Modal */}
        <Dialog open={showImportModal} onOpenChange={setShowImportModal}>
          <DialogContent className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">Import Users from CSV</DialogTitle>
              <DialogDescription className="text-[#4B5563]">
                Upload a CSV file with columns: name, email, password, role, class_id
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label className="block">
                <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-[#121212] rounded-xl cursor-pointer hover:bg-[#FDFBF7] transition-colors">
                  <Upload className="w-12 h-12 text-[#B1A6FF] mb-4" strokeWidth={2.5} />
                  <span className="font-bold text-[#121212]">Click to upload CSV</span>
                  <span className="text-sm text-[#4B5563] mt-1">or drag and drop</span>
                </div>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleImport}
                  className="hidden"
                  data-testid="csv-file-input"
                />
              </label>
            </div>
          </DialogContent>
        </Dialog>

        {/* Assign Subjects Modal */}
        <Dialog open={showAssignModal} onOpenChange={setShowAssignModal}>
          <DialogContent className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">
                Assign Subjects to {selectedUser?.name}
              </DialogTitle>
              <DialogDescription className="text-[#4B5563]">
                Select subjects for this teacher
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-4">
              {/* Current assignments */}
              {teacherSubjects.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Current Subjects</p>
                  <div className="flex flex-wrap gap-2">
                    {teacherSubjects.map(subj => (
                      <span key={subj.id} className="inline-flex items-center gap-2 px-3 py-1 bg-[#A7E4B3] text-[#121212] text-sm font-bold rounded-full border-2 border-[#121212] shadow-brutal-sm">
                        {subj.name} ({subj.class_name})
                        <button onClick={() => handleRemoveSubject(subj.id)} className="hover:text-[#FF9B9B]">
                          <X className="w-4 h-4" strokeWidth={2.5} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {/* Add new */}
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Add Subject</p>
                <Select onValueChange={handleAssignSubject}>
                  <SelectTrigger className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm">
                    <SelectValue placeholder="Select subject to assign" />
                  </SelectTrigger>
                  <SelectContent className="border-2 border-[#121212] shadow-brutal max-h-60">
                    {subjects.filter(s => !teacherSubjects.find(ts => ts.id === s.id)).map(subj => (
                      <SelectItem key={subj.id} value={subj.id}>{subj.name} ({subj.class_name})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setShowAssignModal(false)} className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal">
                Done
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default AdminUsers;
