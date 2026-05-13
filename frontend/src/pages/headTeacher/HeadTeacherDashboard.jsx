import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';
import { getClassRoster, getSubjects, getLectures } from '../../lib/api';
import { Users, BookOpen, Video, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const HeadTeacherDashboard = () => {
  const { user } = useAuth();
  const [roster, setRoster] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.class_id) {
      fetchData();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.class_id]);

  const fetchData = async () => {
    try {
      const [rosterRes, subjectsRes, lecturesRes] = await Promise.all([
        getClassRoster(user.class_id),
        getSubjects({ class_id: user.class_id }),
        getLectures(),
      ]);
      setRoster(rosterRes.data);
      setSubjects(subjectsRes.data);
      setLectures(lecturesRes.data.filter(l => subjectsRes.data.some(s => s.id === l.subject_id)));
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { title: 'Students', value: roster.length, icon: Users, color: 'bg-[#B1A6FF]' },
    { title: 'Subjects', value: subjects.length, icon: BookOpen, color: 'bg-[#A7E4B3]' },
    { title: 'Lectures', value: lectures.length, icon: Video, color: 'bg-[#FFC857]' },
  ];

  if (!user?.class_id) {
    return (
      <DashboardLayout title="Head Teacher Dashboard">
        <div className="text-center py-20">
          <p className="text-[#4B5563] font-medium">No class assigned to you.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Head Teacher Dashboard">
      <div data-testid="head-teacher-dashboard" className="space-y-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

            {/* Quick Links */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <a
                href="/head-teacher/roster"
                className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-6 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
              >
                <Users className="w-8 h-8 text-[#B1A6FF] mb-4" strokeWidth={2.5} />
                <h3 className="text-xl font-heading font-bold text-[#121212] mb-2">Class Roster</h3>
                <p className="text-[#4B5563]">View and manage students in your class</p>
              </a>
              <a
                href="/head-teacher/lectures"
                className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-6 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
              >
                <Video className="w-8 h-8 text-[#A7E4B3] mb-4" strokeWidth={2.5} />
                <h3 className="text-xl font-heading font-bold text-[#121212] mb-2">Manage Lectures</h3>
                <p className="text-[#4B5563]">Upload new lectures and track completion</p>
              </a>
            </div>

            {/* Recent Students */}
            <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-6">
              <h2 className="text-xl font-heading font-bold text-[#121212] mb-4">Class Students</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {roster.slice(0, 12).map(student => (
                  <div key={student.id} className="text-center p-4 bg-[#FDFBF7] border-2 border-[#121212] rounded-xl">
                    <div className="w-12 h-12 mx-auto bg-[#B1A6FF] border-2 border-[#121212] rounded-full flex items-center justify-center font-bold text-lg shadow-brutal-sm mb-2">
                      {student.name.charAt(0)}
                    </div>
                    <p className="font-bold text-[#121212] text-sm truncate">{student.name}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HeadTeacherDashboard;
