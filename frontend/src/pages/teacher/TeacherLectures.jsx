import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';
import { getLectures, createLecture, getLectureCompletions, getTeacherSubjectsList } from '../../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { toast } from 'sonner';
import { Plus, Loader2, Video, Upload, CheckCircle, XCircle, Eye } from 'lucide-react';

const TeacherLectures = () => {
  const { user } = useAuth();
  const [lectures, setLectures] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [selectedLecture, setSelectedLecture] = useState(null);
  const [completions, setCompletions] = useState([]);
  const [formData, setFormData] = useState({ title: '', subject_id: '', video: null });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const subjectsRes = await getTeacherSubjectsList();
      setSubjects(subjectsRes.data);
      
      const lecturesRes = await getLectures();
      const subjectIds = subjectsRes.data.map(s => s.id);
      setLectures(lecturesRes.data.filter(l => subjectIds.includes(l.subject_id)));
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.subject_id || !formData.video) {
      toast.error('Please fill all fields');
      return;
    }
    setSubmitting(true);
    setUploadProgress(0);
    try {
      await createLecture(formData.title, formData.subject_id, formData.video, (progress) => {
        setUploadProgress(progress);
      });
      toast.success('Lecture uploaded successfully');
      setShowUploadModal(false);
      setFormData({ title: '', subject_id: '', video: null });
      setUploadProgress(0);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to upload lecture');
    } finally {
      setSubmitting(false);
    }
  };

  const viewCompletions = async (lecture) => {
    setSelectedLecture(lecture);
    try {
      const response = await getLectureCompletions(lecture.id);
      setCompletions(response.data);
      setShowCompletionModal(true);
    } catch (err) {
      toast.error('Failed to load completions');
    }
  };

  const getSubjectName = (subjectId) => {
    const subject = subjects.find(s => s.id === subjectId);
    return subject?.name || 'Unknown';
  };

  return (
    <DashboardLayout title="My Lectures">
      <div data-testid="teacher-lectures" className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <p className="text-[#4B5563] font-medium">
            Total Lectures: <span className="font-bold text-[#121212]">{lectures.length}</span>
          </p>
          <Button
            onClick={() => setShowUploadModal(true)}
            disabled={subjects.length === 0}
            className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all disabled:opacity-50"
            data-testid="upload-lecture-btn"
          >
            <Upload className="w-4 h-4 mr-2" strokeWidth={2.5} />
            Upload Lecture
          </Button>
        </div>

        {subjects.length === 0 && (
          <div className="bg-[#FFC857] border-2 border-[#121212] rounded-xl shadow-brutal p-4">
            <p className="font-bold text-[#121212]">No subjects assigned yet. Contact admin to assign subjects to you.</p>
          </div>
        )}

        {/* Lectures Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lectures.map(lecture => (
              <div
                key={lecture.id}
                className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal overflow-hidden"
              >
                <div className="aspect-video bg-[#121212] relative">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Video className="w-16 h-16 text-[#B1A6FF]" strokeWidth={2} />
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-[#121212] text-lg mb-2 truncate">{lecture.title}</h3>
                  <p className="text-sm text-[#4B5563] mb-4">
                    <span className="inline-block px-2 py-1 bg-[#B1A6FF] text-[#121212] text-xs font-bold rounded border-2 border-[#121212]">
                      {getSubjectName(lecture.subject_id)}
                    </span>
                  </p>
                  <Button
                    onClick={() => viewCompletions(lecture)}
                    variant="outline"
                    className="w-full border-2 border-[#121212] rounded-lg shadow-brutal-sm hover:-translate-x-[1px] hover:-translate-y-[1px] transition-all"
                    data-testid={`view-completions-${lecture.id}`}
                  >
                    <Eye className="w-4 h-4 mr-2" strokeWidth={2.5} />
                    View Completions
                  </Button>
                </div>
              </div>
            ))}
            {lectures.length === 0 && subjects.length > 0 && (
              <div className="col-span-full text-center py-12 text-[#4B5563]">
                No lectures uploaded yet. Upload your first lecture!
              </div>
            )}
          </div>
        )}

        {/* Upload Modal */}
        <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
          <DialogContent className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">Upload New Lecture</DialogTitle>
              <DialogDescription className="text-[#4B5563]">Add a new video lecture for your students</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Title</label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="e.g., Introduction to Algebra"
                  className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                  data-testid="lecture-title-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Subject</label>
                <Select value={formData.subject_id} onValueChange={(v) => setFormData({...formData, subject_id: v})}>
                  <SelectTrigger className="h-11 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm" data-testid="lecture-subject-select">
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent className="border-2 border-[#121212] shadow-brutal">
                    {subjects.map(subj => (
                      <SelectItem key={subj.id} value={subj.id}>{subj.name} ({subj.class_name})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">Video File</label>
                <label className="block">
                  <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-[#121212] rounded-xl cursor-pointer hover:bg-[#FDFBF7] transition-colors">
                    <Upload className="w-10 h-10 text-[#B1A6FF] mb-2" strokeWidth={2.5} />
                    <span className="font-bold text-[#121212] text-sm">
                      {formData.video ? formData.video.name : 'Click to select video'}
                    </span>
                  </div>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => setFormData({...formData, video: e.target.files[0]})}
                    className="hidden"
                    data-testid="video-file-input"
                  />
                </label>
              </div>
              
              {submitting && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-[#4B5563]">Uploading...</span>
                    <span className="font-bold text-[#121212]">{uploadProgress}%</span>
                  </div>
                  <div className="h-3 bg-[#E5E7EB] border-2 border-[#121212] rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#B1A6FF] transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
              
              <DialogFooter className="gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowUploadModal(false)} className="border-2 border-[#121212] rounded-xl" disabled={submitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting} className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal" data-testid="submit-upload-lecture">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Upload'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Completion Modal */}
        <Dialog open={showCompletionModal} onOpenChange={setShowCompletionModal}>
          <DialogContent className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-heading font-bold text-[#121212]">
                Completion Status: {selectedLecture?.title}
              </DialogTitle>
              <DialogDescription className="text-[#4B5563]">
                Track which students have watched this lecture
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full" data-testid="completions-table">
                <thead className="sticky top-0 bg-white">
                  <tr className="bg-[#B1A6FF]">
                    <th className="px-4 py-3 text-left text-sm font-bold uppercase text-[#121212] border-b-2 border-[#121212]">Student</th>
                    <th className="px-4 py-3 text-center text-sm font-bold uppercase text-[#121212] border-b-2 border-[#121212]">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-bold uppercase text-[#121212] border-b-2 border-[#121212]">Watched At</th>
                  </tr>
                </thead>
                <tbody>
                  {completions.map((item, index) => (
                    <tr key={item.student_id} className={index % 2 === 0 ? 'bg-white' : 'bg-[#FDFBF7]'}>
                      <td className="px-4 py-3 font-medium text-[#121212]">{item.student_name}</td>
                      <td className="px-4 py-3 text-center">
                        {item.watched_at ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#A7E4B3] text-[#121212] text-xs font-bold rounded-full border-2 border-[#121212]">
                            <CheckCircle className="w-4 h-4" strokeWidth={2.5} />
                            Watched
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#FFC857] text-[#121212] text-xs font-bold rounded-full border-2 border-[#121212]">
                            <XCircle className="w-4 h-4" strokeWidth={2.5} />
                            Not Watched
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[#4B5563]">
                        {item.watched_at ? new Date(item.watched_at).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {completions.length === 0 && (
                <div className="text-center py-8 text-[#4B5563]">No students found</div>
              )}
            </div>
            <DialogFooter>
              <Button onClick={() => setShowCompletionModal(false)} className="bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal">
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default TeacherLectures;
