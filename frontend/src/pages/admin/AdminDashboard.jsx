import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { getDashboardStats } from '../../lib/api';
import { Users, GraduationCap, BookOpen, Video, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchStats = async () => {
    try {
      const response = await getDashboardStats();
      setStats(response.data);
    } catch (err) {
      toast.error('Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Teachers',
      value: stats?.total_teachers || 0,
      icon: Users,
      color: 'bg-[#B1A6FF]',
    },
    {
      title: 'Total Students',
      value: stats?.total_students || 0,
      icon: GraduationCap,
      color: 'bg-[#A7E4B3]',
    },
    {
      title: 'Total Classes',
      value: stats?.total_classes || 0,
      icon: BookOpen,
      color: 'bg-[#FFC857]',
    },
    {
      title: 'Total Lectures',
      value: stats?.total_lectures || 0,
      icon: Video,
      color: 'bg-[#FF9B9B]',
    },
  ];

  return (
    <DashboardLayout title="Admin Dashboard">
      <div data-testid="admin-dashboard" className="space-y-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
          </div>
        ) : (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {statCards.map((stat) => (
                <div
                  key={stat.title}
                  className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-6 card-brutal"
                  data-testid={`stat-card-${stat.title.toLowerCase().replace(/\s/g, '-')}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 ${stat.color} border-2 border-[#121212] rounded-xl shadow-brutal-sm flex items-center justify-center`}>
                      <stat.icon className="w-6 h-6 text-[#121212]" strokeWidth={2.5} />
                    </div>
                  </div>
                  <p className="text-sm font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-1">
                    {stat.title}
                  </p>
                  <p className="text-4xl font-heading font-black text-[#121212]">
                    {stat.value.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-6">
              <h2 className="text-xl font-heading font-bold text-[#121212] mb-6">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <a
                  href="/admin/users"
                  className="flex items-center gap-3 p-4 bg-[#FDFBF7] border-2 border-[#121212] rounded-xl shadow-brutal-sm hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal transition-all"
                >
                  <Users className="w-5 h-5 text-[#121212]" strokeWidth={2.5} />
                  <span className="font-bold text-[#121212]">Manage Users</span>
                </a>
                <a
                  href="/admin/classes"
                  className="flex items-center gap-3 p-4 bg-[#FDFBF7] border-2 border-[#121212] rounded-xl shadow-brutal-sm hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal transition-all"
                >
                  <GraduationCap className="w-5 h-5 text-[#121212]" strokeWidth={2.5} />
                  <span className="font-bold text-[#121212]">Manage Classes</span>
                </a>
                <a
                  href="/admin/subjects"
                  className="flex items-center gap-3 p-4 bg-[#FDFBF7] border-2 border-[#121212] rounded-xl shadow-brutal-sm hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal transition-all"
                >
                  <BookOpen className="w-5 h-5 text-[#121212]" strokeWidth={2.5} />
                  <span className="font-bold text-[#121212]">Manage Subjects</span>
                </a>
              </div>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-6">
                <h3 className="text-lg font-heading font-bold text-[#121212] mb-4">System Overview</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-[#E5E7EB]">
                    <span className="text-[#4B5563] font-medium">Total Subjects</span>
                    <span className="font-bold text-[#121212]">{stats?.total_subjects || 0}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-[#E5E7EB]">
                    <span className="text-[#4B5563] font-medium">Grades</span>
                    <span className="font-bold text-[#121212]">7 - 12</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-[#4B5563] font-medium">Sections per Grade</span>
                    <span className="font-bold text-[#121212]">A - H</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#B1A6FF] border-2 border-[#121212] rounded-xl shadow-brutal p-6">
                <h3 className="text-lg font-heading font-bold text-[#121212] mb-4">Getting Started</h3>
                <ul className="space-y-2 text-[#121212]">
                  <li className="flex items-center gap-2">
                    <span className="w-6 h-6 bg-white border-2 border-[#121212] rounded-full flex items-center justify-center text-sm font-bold">1</span>
                    <span className="font-medium">Create classes for all grades</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-6 h-6 bg-white border-2 border-[#121212] rounded-full flex items-center justify-center text-sm font-bold">2</span>
                    <span className="font-medium">Add subjects to each class</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-6 h-6 bg-white border-2 border-[#121212] rounded-full flex items-center justify-center text-sm font-bold">3</span>
                    <span className="font-medium">Register teachers and students</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-6 h-6 bg-white border-2 border-[#121212] rounded-full flex items-center justify-center text-sm font-bold">4</span>
                    <span className="font-medium">Assign teachers to subjects</span>
                  </li>
                </ul>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
