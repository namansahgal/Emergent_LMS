import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { getLectures, getSubjects } from '../../lib/api';
import { Loader2, Video, CheckCircle, ArrowLeft, Play } from 'lucide-react';
import { toast } from 'sonner';

const StudentSubject = () => {
  const { subjectId } = useParams();
  const [lectures, setLectures] = useState([]);
  const [subject, setSubject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId]);

  const fetchData = async () => {
    try {
      const [lecturesRes, subjectsRes] = await Promise.all([
        getLectures({ subject_id: subjectId }),
        getSubjects(),
      ]);
      setLectures(lecturesRes.data);
      setSubject(subjectsRes.data.find(s => s.id === subjectId));
    } catch (err) {
      toast.error('Failed to load lectures');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title={subject?.name || 'Subject'}>
      <div data-testid="student-subject" className="space-y-6">
        {/* Back Button */}
        <Link
          to="/student/dashboard"
          className="inline-flex items-center gap-2 text-[#4B5563] hover:text-[#121212] font-medium transition-colors"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2.5} />
          Back to Subjects
        </Link>

        {/* Subject Header */}
        {subject && (
          <div className="bg-[#B1A6FF] border-2 border-[#121212] rounded-xl shadow-brutal p-6">
            <h2 className="text-2xl font-heading font-bold text-[#121212]">{subject.name}</h2>
            <p className="text-[#121212] font-medium">Class {subject.class_name} • {lectures.length} Lectures</p>
          </div>
        )}

        {/* Lectures List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lectures.map(lecture => (
              <Link
                key={lecture.id}
                to={`/student/lecture/${lecture.id}`}
                className="group bg-white border-2 border-[#121212] rounded-xl shadow-brutal overflow-hidden hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg transition-all"
                data-testid={`lecture-card-${lecture.id}`}
              >
                {/* Thumbnail */}
                <div className="aspect-video bg-[#121212] relative">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Video className="w-16 h-16 text-[#B1A6FF]" strokeWidth={2} />
                  </div>
                  
                  {/* Play Button Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-[#121212]/50">
                    <div className="w-16 h-16 bg-[#B1A6FF] border-2 border-[#121212] rounded-full flex items-center justify-center shadow-brutal">
                      <Play className="w-8 h-8 text-[#121212] ml-1" strokeWidth={2.5} fill="#121212" />
                    </div>
                  </div>
                  
                  {/* Watched Badge */}
                  {lecture.watched && (
                    <div className="absolute top-3 right-3">
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#A7E4B3] text-[#121212] text-xs font-bold rounded-full border-2 border-[#121212] shadow-brutal-sm">
                        <CheckCircle className="w-4 h-4" strokeWidth={2.5} />
                        Watched
                      </span>
                    </div>
                  )}
                </div>
                
                {/* Content */}
                <div className="p-4">
                  <h3 className="font-bold text-[#121212] text-lg mb-2 truncate">{lecture.title}</h3>
                  <p className="text-sm text-[#4B5563]">
                    By {lecture.uploaded_by_name}
                  </p>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    {new Date(lecture.created_at).toLocaleDateString()}
                  </p>
                </div>
              </Link>
            ))}
            {lectures.length === 0 && (
              <div className="col-span-full text-center py-12 text-[#4B5563]">
                No lectures available for this subject yet
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentSubject;
