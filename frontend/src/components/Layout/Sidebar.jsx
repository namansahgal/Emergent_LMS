import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  Video,
  LogOut,
  School,
  FileText,
  MessageCircleQuestion,
  ClipboardList,
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout, isAdmin, isHeadTeacher, isTeacher, isStudent } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
      isActive
        ? 'bg-[#B1A6FF] border-2 border-[#121212] shadow-brutal text-[#121212]'
        : 'text-[#4B5563] hover:bg-white hover:border-2 hover:border-[#121212] hover:shadow-brutal hover:-translate-x-[2px] hover:-translate-y-[2px]'
    }`;

  return (
    <aside className="w-64 min-h-screen bg-[#FDFBF7] border-r-2 border-[#121212] flex flex-col" data-testid="sidebar">
      {/* Logo */}
      <div className="p-6 border-b-2 border-[#121212]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#B1A6FF] border-2 border-[#121212] rounded-xl shadow-brutal flex items-center justify-center">
            <School className="w-6 h-6 text-[#121212]" strokeWidth={2.5} />
          </div>
          <span className="text-xl font-heading font-black text-[#121212]">SchoolLMS</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {/* Admin Navigation */}
        {isAdmin && (
          <>
            <NavLink to="/admin/dashboard" className={getLinkClass} data-testid="nav-dashboard">
              <LayoutDashboard className="w-5 h-5" strokeWidth={2.5} />
              Dashboard
            </NavLink>
            <NavLink to="/admin/users" className={getLinkClass} data-testid="nav-users">
              <Users className="w-5 h-5" strokeWidth={2.5} />
              Users
            </NavLink>
            <NavLink to="/admin/classes" className={getLinkClass} data-testid="nav-classes">
              <GraduationCap className="w-5 h-5" strokeWidth={2.5} />
              Classes
            </NavLink>
            <NavLink to="/admin/subjects" className={getLinkClass} data-testid="nav-subjects">
              <BookOpen className="w-5 h-5" strokeWidth={2.5} />
              Subjects
            </NavLink>
          </>
        )}

        {/* Head Teacher Navigation */}
        {isHeadTeacher && (
          <>
            <NavLink to="/head-teacher/dashboard" className={getLinkClass} data-testid="nav-dashboard">
              <LayoutDashboard className="w-5 h-5" strokeWidth={2.5} />
              Dashboard
            </NavLink>
            <NavLink to="/head-teacher/roster" className={getLinkClass} data-testid="nav-roster">
              <ClipboardList className="w-5 h-5" strokeWidth={2.5} />
              Class Roster
            </NavLink>
            <NavLink to="/head-teacher/lectures" className={getLinkClass} data-testid="nav-lectures">
              <Video className="w-5 h-5" strokeWidth={2.5} />
              Lectures
            </NavLink>
          </>
        )}

        {/* Teacher Navigation */}
        {isTeacher && (
          <>
            <NavLink to="/teacher/dashboard" className={getLinkClass} data-testid="nav-dashboard">
              <LayoutDashboard className="w-5 h-5" strokeWidth={2.5} />
              Dashboard
            </NavLink>
            <NavLink to="/teacher/lectures" className={getLinkClass} data-testid="nav-lectures">
              <Video className="w-5 h-5" strokeWidth={2.5} />
              My Lectures
            </NavLink>
          </>
        )}

        {/* Student Navigation */}
        {isStudent && (
          <>
            <NavLink to="/student/dashboard" className={getLinkClass} data-testid="nav-dashboard">
              <LayoutDashboard className="w-5 h-5" strokeWidth={2.5} />
              My Subjects
            </NavLink>
            <NavLink to="/student/doubts" className={getLinkClass} data-testid="nav-doubts">
              <MessageCircleQuestion className="w-5 h-5" strokeWidth={2.5} />
              My Doubts
            </NavLink>
          </>
        )}
      </nav>

      {/* User Info & Logout */}
      <div className="p-4 border-t-2 border-[#121212]">
        <div className="bg-white border-2 border-[#121212] rounded-xl p-4 shadow-brutal mb-4">
          <p className="font-bold text-[#121212] truncate">{user?.name}</p>
          <p className="text-sm text-[#4B5563] truncate">{user?.email}</p>
          <span className="inline-block mt-2 px-3 py-1 bg-[#B1A6FF] text-[#121212] text-xs font-bold rounded-full border-2 border-[#121212] shadow-brutal-sm uppercase">
            {user?.role?.replace('_', ' ')}
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#FF9B9B] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
          data-testid="logout-btn"
        >
          <LogOut className="w-5 h-5" strokeWidth={2.5} />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
