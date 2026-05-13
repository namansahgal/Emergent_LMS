import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';
import { getStudentSubjects } from '../../lib/api';
import { Loader2, BookOpen, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

const subjectImages = {
  'Mathematics': 'https://images.unsplash.com/photo-1746468658977-ca0e86446486?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzR8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMG1hdGglMjBnZW9tZXRyeXxlbnwwfHx8fDE3NzgwNzU2Mzd8MA&ixlib=rb-4.1.0&q=85',
  'Science': 'https://static.prod-images.emergentagent.com/jobs/3cae333e-c6ba-4a2f-bed4-f07b6af0a8e2/images/a858cfb6b8ebdea8f8cd8387256b3bb8aae4810bfe447a12d0cbd0ba042204b4.png',
  'English': 'https://static.prod-images.emergentagent.com/jobs/3cae333e-c6ba-4a2f-bed4-f07b6af0a8e2/images/1b3cfdb24afd791ff32b1785ee8b0a127740f5a83ed8db23b22fa4972b995f0b.png',
  'History': 'https://static.prod-images.emergentagent.com/jobs/3cae333e-c6ba-4a2f-bed4-f07b6af0a8e2/images/fe3b2352cf353274189257210460002bcc000576d8070317fbd6484c1803c59c.png',
  'Geography': 'https://static.prod-images.emergentagent.com/jobs/3cae333e-c6ba-4a2f-bed4-f07b6af0a8e2/images/fe3b2352cf353274189257210460002bcc000576d8070317fbd6484c1803c59c.png',
};

const subjectColors = {
  'Mathematics': 'bg-[#B1A6FF]',
  'Science': 'bg-[#A7E4B3]',
  'English': 'bg-[#FFC857]',
  'History': 'bg-[#FF9B9B]',
  'Geography': 'bg-[#B1A6FF]',
};

const StudentDashboard = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSubjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await getStudentSubjects();
      setSubjects(response.data);
    } catch (err) {
      toast.error('Failed to load subjects');
    } finally {
      setLoading(false);
    }
  };

  const getSubjectImage = (name) => {
    return subjectImages[name] || subjectImages['Mathematics'];
  };

  const getSubjectColor = (name) => {
    return subjectColors[name] || 'bg-[#B1A6FF]';
  };

  if (!user?.class_id) {
    return (
      <DashboardLayout title="My Subjects">
        <div className="text-center py-20">
          <p className="text-[#4B5563] font-medium">No class assigned to you. Contact admin.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Subjects">
      <div data-testid="student-dashboard" className="space-y-8">
        {/* Welcome Banner */}
        <div className="bg-[#B1A6FF] border-2 border-[#121212] rounded-2xl shadow-brutal-xl p-8">
          <h2 className="text-2xl font-heading font-black text-[#121212] mb-2">
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h2>
          <p className="text-[#121212] font-medium">
            Ready to learn something new today? Choose a subject to start watching lectures.
          </p>
        </div>

        {/* Subjects Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {subjects.map(subject => (
              <Link
                key={subject.id}
                to={`/student/subject/${subject.id}`}
                className="group bg-white border-2 border-[#121212] rounded-xl shadow-brutal overflow-hidden hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
                data-testid={`subject-card-${subject.id}`}
              >
                {/* Image */}
                <div className="aspect-video relative overflow-hidden">
                  <img
                    src={getSubjectImage(subject.name)}
                    alt={subject.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121212]/60 to-transparent" />
                </div>
                
                {/* Content */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`w-10 h-10 ${getSubjectColor(subject.name)} border-2 border-[#121212] rounded-lg flex items-center justify-center shadow-brutal-sm`}>
                      <BookOpen className="w-5 h-5" strokeWidth={2.5} />
                    </span>
                    <span className="px-3 py-1 bg-[#FDFBF7] text-[#121212] text-xs font-bold rounded-full border-2 border-[#121212]">
                      Class {subject.class_name}
                    </span>
                  </div>
                  <h3 className="text-lg font-heading font-bold text-[#121212] mb-3">{subject.name}</h3>
                  <div className="flex items-center text-[#B1A6FF] font-bold text-sm group-hover:text-[#9688FF]">
                    View Lectures
                    <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" strokeWidth={2.5} />
                  </div>
                </div>
              </Link>
            ))}
            {subjects.length === 0 && (
              <div className="col-span-full text-center py-12 text-[#4B5563]">
                No subjects available for your class
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;
