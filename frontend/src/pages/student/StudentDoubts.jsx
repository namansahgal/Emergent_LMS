import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';
import { getStudentSubjects, getLectures, getDoubts } from '../../lib/api';
import { Link } from 'react-router-dom';
import { Loader2, MessageCircleQuestion, CheckCircle, Clock, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

const StudentDoubts = () => {
  const { user } = useAuth();
  const [doubts, setDoubts] = useState([]);
  const [lectures, setLectures] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      // Get student's subjects
      const subjectsRes = await getStudentSubjects();
      const subjectIds = subjectsRes.data.map(s => s.id);
      
      // Get lectures for all subjects
      const lecturesRes = await getLectures();
      const studentLectures = lecturesRes.data.filter(l => subjectIds.includes(l.subject_id));
      
      // Create lecture map
      const lectureMap = {};
      studentLectures.forEach(l => { lectureMap[l.id] = l; });
      setLectures(lectureMap);
      
      // Get doubts for each lecture
      const allDoubts = [];
      for (const lecture of studentLectures) {
        try {
          const doubtsRes = await getDoubts(lecture.id);
          // Filter only this student's doubts
          const myDoubts = doubtsRes.data.filter(d => d.student_id === user?.id);
          allDoubts.push(...myDoubts.map(d => ({ ...d, lecture })));
        } catch (err) {
          // Continue fetching other lectures if one fails
          console.debug(`Failed to fetch doubts for lecture ${lecture.id}:`, err.message);
        }
      }
      setDoubts(allDoubts);
    } catch (err) {
      toast.error('Failed to load doubts');
    } finally {
      setLoading(false);
    }
  };

  const resolvedDoubts = doubts.filter(d => d.resolved);
  const pendingDoubts = doubts.filter(d => !d.resolved);

  return (
    <DashboardLayout title="My Doubts">
      <div data-testid="student-doubts" className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#B1A6FF] border-2 border-[#121212] rounded-lg flex items-center justify-center">
                <MessageCircleQuestion className="w-5 h-5" strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-sm text-[#4B5563] font-medium">Total Questions</p>
                <p className="text-2xl font-heading font-bold text-[#121212]">{doubts.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#A7E4B3] border-2 border-[#121212] rounded-lg flex items-center justify-center">
                <CheckCircle className="w-5 h-5" strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-sm text-[#4B5563] font-medium">Answered</p>
                <p className="text-2xl font-heading font-bold text-[#121212]">{resolvedDoubts.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#FFC857] border-2 border-[#121212] rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5" strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-sm text-[#4B5563] font-medium">Pending</p>
                <p className="text-2xl font-heading font-bold text-[#121212]">{pendingDoubts.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Doubts List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
          </div>
        ) : doubts.length > 0 ? (
          <div className="space-y-4">
            {/* Pending Doubts */}
            {pendingDoubts.length > 0 && (
              <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal overflow-hidden">
                <div className="bg-[#FFC857] border-b-2 border-[#121212] p-4">
                  <h2 className="font-heading font-bold text-[#121212]">Pending Questions ({pendingDoubts.length})</h2>
                </div>
                <div className="divide-y-2 divide-[#E5E7EB]">
                  {pendingDoubts.map(doubt => (
                    <div key={doubt.id} className="p-4 hover:bg-[#FDFBF7] transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <p className="font-bold text-[#121212] mb-1">{doubt.question}</p>
                          <p className="text-sm text-[#4B5563]">
                            Lecture: {doubt.lecture?.title} • Asked {new Date(doubt.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Link
                          to={`/student/lecture/${doubt.lecture_id}`}
                          className="flex items-center gap-1 text-[#B1A6FF] font-bold text-sm hover:text-[#9688FF]"
                        >
                          View <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Resolved Doubts */}
            {resolvedDoubts.length > 0 && (
              <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal overflow-hidden">
                <div className="bg-[#A7E4B3] border-b-2 border-[#121212] p-4">
                  <h2 className="font-heading font-bold text-[#121212]">Answered Questions ({resolvedDoubts.length})</h2>
                </div>
                <div className="divide-y-2 divide-[#E5E7EB]">
                  {resolvedDoubts.map(doubt => (
                    <div key={doubt.id} className="p-4 hover:bg-[#FDFBF7] transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <p className="font-bold text-[#121212] mb-1">{doubt.question}</p>
                          <p className="text-[#4B5563] text-sm mb-2">
                            <span className="font-medium">Answer:</span> {doubt.answer}
                          </p>
                          <p className="text-xs text-[#9CA3AF]">
                            Lecture: {doubt.lecture?.title} • Answered by {doubt.answered_by_name}
                          </p>
                        </div>
                        <Link
                          to={`/student/lecture/${doubt.lecture_id}`}
                          className="flex items-center gap-1 text-[#B1A6FF] font-bold text-sm hover:text-[#9688FF]"
                        >
                          View <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-12 text-center">
            <MessageCircleQuestion className="w-16 h-16 text-[#B1A6FF] mx-auto mb-4" strokeWidth={2} />
            <h3 className="text-xl font-heading font-bold text-[#121212] mb-2">No Questions Yet</h3>
            <p className="text-[#4B5563]">
              When you have doubts while watching lectures, you can ask questions there!
            </p>
            <Link
              to="/student/dashboard"
              className="inline-flex items-center gap-2 mt-4 px-6 py-3 bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
            >
              Browse Subjects <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
            </Link>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentDoubts;
