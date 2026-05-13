import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';
import { getClassRoster } from '../../lib/api';
import { Loader2, Mail, User } from 'lucide-react';
import { toast } from 'sonner';

const HeadTeacherRoster = () => {
  const { user } = useAuth();
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.class_id) {
      fetchRoster();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.class_id]);

  const fetchRoster = async () => {
    try {
      const response = await getClassRoster(user.class_id);
      setRoster(response.data);
    } catch (err) {
      toast.error('Failed to load class roster');
    } finally {
      setLoading(false);
    }
  };

  if (!user?.class_id) {
    return (
      <DashboardLayout title="Class Roster">
        <div className="text-center py-20">
          <p className="text-[#4B5563] font-medium">No class assigned to you.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Class Roster">
      <div data-testid="head-teacher-roster" className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-[#4B5563] font-medium">
            Total Students: <span className="font-bold text-[#121212]">{roster.length}</span>
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
          </div>
        ) : (
          <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal overflow-hidden">
            <table className="w-full" data-testid="roster-table">
              <thead>
                <tr className="bg-[#B1A6FF]">
                  <th className="px-6 py-4 text-left text-sm font-bold uppercase tracking-wider text-[#121212] border-b-2 border-[#121212]">Student</th>
                  <th className="px-6 py-4 text-left text-sm font-bold uppercase tracking-wider text-[#121212] border-b-2 border-[#121212]">Email</th>
                  <th className="px-6 py-4 text-left text-sm font-bold uppercase tracking-wider text-[#121212] border-b-2 border-[#121212]">Joined</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((student, index) => (
                  <tr key={student.id} className={index % 2 === 0 ? 'bg-white' : 'bg-[#FDFBF7]'}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#B1A6FF] border-2 border-[#121212] rounded-full flex items-center justify-center font-bold shadow-brutal-sm">
                          {student.name.charAt(0)}
                        </div>
                        <span className="font-bold text-[#121212]">{student.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[#4B5563]">{student.email}</td>
                    <td className="px-6 py-4 text-[#4B5563]">
                      {new Date(student.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {roster.length === 0 && (
              <div className="text-center py-12 text-[#4B5563]">
                No students in this class
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HeadTeacherRoster;
