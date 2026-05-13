import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { getLecture, markLectureViewed, getDoubts, createDoubt, answerDoubt } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { toast } from 'sonner';
import { Loader2, ArrowLeft, CheckCircle, MessageCircleQuestion, Send, User } from 'lucide-react';

const StudentLecture = () => {
  const { lectureId } = useParams();
  const { user } = useAuth();
  const videoRef = useRef(null);
  const [lecture, setLecture] = useState(null);
  const [doubts, setDoubts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [watched, setWatched] = useState(false);
  const [progress, setProgress] = useState(0);
  const [newQuestion, setNewQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [answeringId, setAnsweringId] = useState(null);
  const [answerText, setAnswerText] = useState('');

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lectureId]);

  const fetchData = async () => {
    try {
      const [lectureRes, doubtsRes] = await Promise.all([
        getLecture(lectureId),
        getDoubts(lectureId),
      ]);
      setLecture(lectureRes.data);
      setWatched(lectureRes.data.watched || false);
      setDoubts(doubtsRes.data);
    } catch (err) {
      toast.error('Failed to load lecture');
    } finally {
      setLoading(false);
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const currentProgress = (video.currentTime / video.duration) * 100;
    setProgress(currentProgress);
    
    // Mark as watched at 80%
    if (currentProgress >= 80 && !watched && user?.role === 'student') {
      markAsWatched();
    }
  };

  const markAsWatched = async () => {
    try {
      await markLectureViewed(lectureId);
      setWatched(true);
      toast.success('Lecture marked as watched!');
    } catch (err) {
      // Silent fail - likely already watched
      console.debug('Mark as watched:', err.response?.data?.message || 'Already marked');
    }
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!newQuestion.trim()) {
      toast.error('Please enter a question');
      return;
    }
    setSubmitting(true);
    try {
      await createDoubt(lectureId, newQuestion);
      toast.success('Question posted!');
      setNewQuestion('');
      const doubtsRes = await getDoubts(lectureId);
      setDoubts(doubtsRes.data);
    } catch (err) {
      toast.error('Failed to post question');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnswer = async (doubtId) => {
    if (!answerText.trim()) {
      toast.error('Please enter an answer');
      return;
    }
    setSubmitting(true);
    try {
      await answerDoubt(doubtId, answerText);
      toast.success('Answer posted!');
      setAnsweringId(null);
      setAnswerText('');
      const doubtsRes = await getDoubts(lectureId);
      setDoubts(doubtsRes.data);
    } catch (err) {
      toast.error('Failed to post answer');
    } finally {
      setSubmitting(false);
    }
  };

  const canAnswer = user?.role === 'teacher' || user?.role === 'head_teacher';

  if (loading) {
    return (
      <DashboardLayout title="Lecture">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-[#B1A6FF]" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={lecture?.title || 'Lecture'}>
      <div data-testid="student-lecture" className="space-y-6">
        {/* Back Button */}
        <Link
          to={lecture?.subject_id ? `/student/subject/${lecture.subject_id}` : '/student/dashboard'}
          className="inline-flex items-center gap-2 text-[#4B5563] hover:text-[#121212] font-medium transition-colors"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2.5} />
          Back to Lectures
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Video Player - Spans 2 columns */}
          <div className="lg:col-span-2 space-y-4">
            {/* Video Container */}
            <div className="bg-white border-2 border-[#121212] rounded-2xl overflow-hidden shadow-brutal-xl">
              <div className="aspect-video bg-[#121212] relative">
                {/* Note: Using a placeholder since mock Cloudinary URLs won't work */}
                <video
                  ref={videoRef}
                  className="w-full h-full"
                  controls
                  onTimeUpdate={handleTimeUpdate}
                  poster="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&h=450&fit=crop"
                >
                  <source src={lecture?.video_url} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
                
                {/* Watched Badge */}
                {watched && (
                  <div className="absolute top-4 right-4">
                    <span className="inline-flex items-center gap-2 px-4 py-2 bg-[#A7E4B3] text-[#121212] font-bold rounded-full border-2 border-[#121212] shadow-brutal">
                      <CheckCircle className="w-5 h-5" strokeWidth={2.5} />
                      Watched
                    </span>
                  </div>
                )}
              </div>
              
              {/* Progress Bar */}
              <div className="p-4 border-t-2 border-[#121212]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-[#4B5563]">Watch Progress</span>
                  <span className="text-sm font-bold text-[#121212]">{Math.round(progress)}%</span>
                </div>
                <div className="h-3 bg-[#E5E7EB] border-2 border-[#121212] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[#B1A6FF] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                    data-testid="video-progress-bar"
                  />
                </div>
                <p className="text-xs text-[#9CA3AF] mt-2">
                  {progress < 80 
                    ? `Watch ${Math.round(80 - progress)}% more to mark as complete`
                    : 'Lecture completed!'}
                </p>
              </div>
            </div>

            {/* Lecture Info */}
            <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal p-6">
              <h1 className="text-2xl font-heading font-bold text-[#121212] mb-2">{lecture?.title}</h1>
              <div className="flex items-center gap-4 text-[#4B5563]">
                <span className="px-3 py-1 bg-[#B1A6FF] text-[#121212] text-sm font-bold rounded-full border-2 border-[#121212]">
                  {lecture?.subject_name}
                </span>
                <span>By {lecture?.uploaded_by_name}</span>
                <span>{new Date(lecture?.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Doubts Section - Right Column */}
          <div className="lg:col-span-1">
            <div className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal overflow-hidden h-fit">
              <div className="bg-[#FFC857] border-b-2 border-[#121212] p-4">
                <h2 className="text-lg font-heading font-bold text-[#121212] flex items-center gap-2">
                  <MessageCircleQuestion className="w-5 h-5" strokeWidth={2.5} />
                  Questions & Answers
                </h2>
              </div>
              
              {/* Ask Question Form (Students only) */}
              {user?.role === 'student' && (
                <form onSubmit={handleAskQuestion} className="p-4 border-b-2 border-[#121212]">
                  <textarea
                    value={newQuestion}
                    onChange={(e) => setNewQuestion(e.target.value)}
                    placeholder="Ask a question..."
                    rows={3}
                    className="w-full mb-3 px-4 py-3 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm focus:ring-4 focus:ring-[#B1A6FF]/50 focus:outline-none resize-none font-medium"
                    data-testid="doubt-input"
                  />
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal"
                    data-testid="submit-doubt-btn"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" strokeWidth={2.5} />
                        Ask Question
                      </>
                    )}
                  </Button>
                </form>
              )}
              
              {/* Doubts List */}
              <div className="max-h-96 overflow-y-auto" data-testid="doubts-list">
                {doubts.length > 0 ? (
                  doubts.map(doubt => (
                    <div key={doubt.id} className="p-4 border-b border-[#E5E7EB] last:border-b-0">
                      {/* Question */}
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-8 h-8 bg-[#B1A6FF] border-2 border-[#121212] rounded-full flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4" strokeWidth={2.5} />
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-[#121212] text-sm">{doubt.student_name}</p>
                          <p className="text-[#4B5563] mt-1">{doubt.question}</p>
                          <p className="text-xs text-[#9CA3AF] mt-1">
                            {new Date(doubt.created_at).toLocaleString()}
                          </p>
                        </div>
                        <span className={`px-2 py-1 text-xs font-bold rounded-full border-2 border-[#121212] ${
                          doubt.resolved 
                            ? 'bg-[#A7E4B3] text-[#121212]' 
                            : 'bg-[#FFC857] text-[#121212]'
                        }`}>
                          {doubt.resolved ? 'Resolved' : 'Pending'}
                        </span>
                      </div>
                      
                      {/* Answer */}
                      {doubt.answer && (
                        <div className="ml-11 p-3 bg-[#FDFBF7] border-2 border-[#121212] rounded-xl">
                          <p className="font-bold text-[#121212] text-sm">{doubt.answered_by_name} (Teacher)</p>
                          <p className="text-[#4B5563] mt-1">{doubt.answer}</p>
                        </div>
                      )}
                      
                      {/* Answer Form (Teachers only) */}
                      {canAnswer && !doubt.resolved && (
                        answeringId === doubt.id ? (
                          <div className="ml-11 mt-3 space-y-2">
                            <Input
                              value={answerText}
                              onChange={(e) => setAnswerText(e.target.value)}
                              placeholder="Type your answer..."
                              className="bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm"
                            />
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleAnswer(doubt.id)}
                                disabled={submitting}
                                size="sm"
                                className="bg-[#A7E4B3] text-[#121212] font-bold border-2 border-[#121212] rounded-lg shadow-brutal-sm"
                                data-testid={`doubt-resolve-btn-${doubt.id}`}
                              >
                                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit'}
                              </Button>
                              <Button
                                onClick={() => { setAnsweringId(null); setAnswerText(''); }}
                                size="sm"
                                variant="outline"
                                className="border-2 border-[#121212] rounded-lg"
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => setAnsweringId(doubt.id)}
                            className="ml-11 mt-2 text-sm font-bold text-[#B1A6FF] hover:text-[#9688FF]"
                          >
                            Answer this question
                          </button>
                        )
                      )}
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-[#4B5563]">
                    No questions yet. Be the first to ask!
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentLecture;
