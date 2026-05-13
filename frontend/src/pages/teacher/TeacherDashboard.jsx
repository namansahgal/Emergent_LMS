import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';
import { getTeacherSubjectsList, getLectures } from '../../lib/api';
import { BookOpen, Video, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      const subjectsRes = await getTeacherSubjectsList();
      setSubjects(subjectsRes.data);
      
      const lecturesRes = await getLectures();
      const subjectIds = subjectsRes.data.map(s => s.id);
      setLectures(lecturesRes.data.filter(l => subjectIds.includes(l.subject_id)));
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { title: 'My Subjects', value: subjects.length, icon: BookOpen, color: 'bg-[#B1A6FF]' },
    { title: 'My Lectures', value: lectures.length, icon: Video, color: 'bg-[#A7E4B3]' },
  ];

  return (
    <DashboardLayout title="Teacher Dashboard">
      <div data-testid="teacher-dashboard" className="space-y-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {stats.map((stat) => (
                <div
                  key={stat.title}
                  className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-6 card-brutal"
                >
                  <div className={`w-12 h-12 ${stat.color} border-2 border-[#121212] rounded-xl shadow-brutal-sm flex items-center justify-center mb-4`}>
                    <stat.icon className="w-6 h-6 text-[#121212]" strokeWidth={2.5} />
                  </div>
                  <p className="text-sm font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-1">{stat.title}</p>
                  <p className="text-4xl font-heading font-black text-[#121212]">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Assigned Subjects */}
            <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-6">
              <h2 className="text-xl font-heading font-bold text-[#121212] mb-4">My Assigned Subjects</h2>
              {subjects.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {subjects.map(subj => (
                    <div
                      key={subj.id}
                      className="p-4 bg-[#FDFBF7] border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                    >
                      <div className="w-10 h-10 bg-[#B1A6FF] border-2 border-[#121212] rounded-lg flex items-center justify-center shadow-brutal-sm mb-3">
                        <BookOpen className="w-5 h-5" strokeWidth={2.5} />
                      </div>
                      <p className="font-bold text-[#121212]">{subj.name}</p>
                      <p className="text-sm text-[#4B5563]">Class {subj.class_name}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#4B5563]">No subjects assigned yet. Contact admin to assign subjects.</p>
              )}
            </div>

            {/* Quick Link */}
            <a
              href="/teacher/lectures"
              className="block bg-[#A7E4B3] border-2 border-[#121212] rounded-xl shadow-brutal p-6 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
            >
              <Video className="w-8 h-8 text-[#121212] mb-4" strokeWidth={2.5} />
              <h3 className="text-xl font-heading font-bold text-[#121212] mb-2">Manage Lectures</h3>
              <p className="text-[#121212]">Upload new lectures and track student completion</p>
            </a>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default TeacherDashboard;
