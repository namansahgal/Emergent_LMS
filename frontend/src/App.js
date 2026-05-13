import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Toaster } from './components/ui/sonner';
import '@/App.css';

// Pages
import Login from './pages/Login';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminClasses from './pages/admin/AdminClasses';
import AdminSubjects from './pages/admin/AdminSubjects';

// Head Teacher Pages
import HeadTeacherDashboard from './pages/headTeacher/HeadTeacherDashboard';
import HeadTeacherRoster from './pages/headTeacher/HeadTeacherRoster';
import HeadTeacherLectures from './pages/headTeacher/HeadTeacherLectures';

// Teacher Pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherLectures from './pages/teacher/TeacherLectures';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import StudentSubject from './pages/student/StudentSubject';
import StudentLecture from './pages/student/StudentLecture';
import StudentDoubts from './pages/student/StudentDoubts';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center">
        <div className="w-12 h-12 bg-[#B1A6FF] border-2 border-[#121212] rounded-xl shadow-brutal animate-pulse" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard based on role
    switch (user.role) {
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />;
      case 'head_teacher':
        return <Navigate to="/head-teacher/dashboard" replace />;
      case 'teacher':
        return <Navigate to="/teacher/dashboard" replace />;
      case 'student':
        return <Navigate to="/student/dashboard" replace />;
      default:
        return <Navigate to="/login" replace />;
    }
  }

  return children;
};

// Home redirect based on role
const HomeRedirect = () => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center">
        <div className="w-12 h-12 bg-[#B1A6FF] border-2 border-[#121212] rounded-xl shadow-brutal animate-pulse" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  switch (user.role) {
    case 'admin':
      return <Navigate to="/admin/dashboard" replace />;
    case 'head_teacher':
      return <Navigate to="/head-teacher/dashboard" replace />;
    case 'teacher':
      return <Navigate to="/teacher/dashboard" replace />;
    case 'student':
      return <Navigate to="/student/dashboard" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      
      {/* Home Redirect */}
      <Route path="/" element={<HomeRedirect />} />

      {/* Admin Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminUsers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/classes"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminClasses />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/subjects"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminSubjects />
          </ProtectedRoute>
        }
      />

      {/* Head Teacher Routes */}
      <Route
        path="/head-teacher/dashboard"
        element={
          <ProtectedRoute allowedRoles={['head_teacher']}>
            <HeadTeacherDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/head-teacher/roster"
        element={
          <ProtectedRoute allowedRoles={['head_teacher']}>
            <HeadTeacherRoster />
          </ProtectedRoute>
        }
      />
      <Route
        path="/head-teacher/lectures"
        element={
          <ProtectedRoute allowedRoles={['head_teacher']}>
            <HeadTeacherLectures />
          </ProtectedRoute>
        }
      />

      {/* Teacher Routes */}
      <Route
        path="/teacher/dashboard"
        element={
          <ProtectedRoute allowedRoles={['teacher']}>
            <TeacherDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teacher/lectures"
        element={
          <ProtectedRoute allowedRoles={['teacher']}>
            <TeacherLectures />
          </ProtectedRoute>
        }
      />

      {/* Student Routes */}
      <Route
        path="/student/dashboard"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/subject/:subjectId"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentSubject />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/lecture/:lectureId"
        element={
          <ProtectedRoute allowedRoles={['student', 'teacher', 'head_teacher']}>
            <StudentLecture />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/doubts"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentDoubts />
          </ProtectedRoute>
        }
      />

      {/* Catch all - redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
          <Toaster 
            position="top-right"
            toastOptions={{
              className: 'border-2 border-[#121212] shadow-brutal',
            }}
          />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
