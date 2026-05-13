import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { School, Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { seedDatabase } from '../lib/api';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user) {
      redirectBasedOnRole(user.role);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user]);

  const redirectBasedOnRole = (role) => {
    switch (role) {
      case 'admin':
        navigate('/admin/dashboard');
        break;
      case 'head_teacher':
        navigate('/head-teacher/dashboard');
        break;
      case 'teacher':
        navigate('/teacher/dashboard');
        break;
      case 'student':
        navigate('/student/dashboard');
        break;
      default:
        navigate('/');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      const userData = await login(email, password);
      toast.success(`Welcome back, ${userData.name}!`);
      redirectBasedOnRole(userData.role);
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedDatabase();
      toast.success('Database seeded! You can now login with admin@school.com / admin123');
    } catch (err) {
      const msg = err.response?.data?.message || 'Seeding completed';
      toast.info(msg);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex" data-testid="login-page">
      {/* Left side - Hero Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#B1A6FF]/20 to-[#FFC857]/20" />
        <img
          src="https://images.unsplash.com/photo-1721702754494-fdd7189f946c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MTJ8MHwxfHNlYXJjaHwxfHxoaWdoJTIwc2Nob29sJTIwc3R1ZGVudHMlMjBzdHVkeWluZ3xlbnwwfHx8fDE3NzgwNzU2Mzd8MA&ixlib=rb-4.1.0&q=85"
          alt="Students studying"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#121212]/80 via-transparent to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <h2 className="text-4xl font-heading font-black mb-4">
            Welcome to SchoolLMS
          </h2>
          <p className="text-lg text-white/80 font-medium">
            Your complete learning management solution for modern education.
            Connect teachers and students seamlessly.
          </p>
        </div>
      </div>

      {/* Right side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-12">
            <div className="w-14 h-14 bg-[#B1A6FF] border-2 border-[#121212] rounded-2xl shadow-brutal flex items-center justify-center">
              <School className="w-8 h-8 text-[#121212]" strokeWidth={2.5} />
            </div>
            <span className="text-3xl font-heading font-black text-[#121212]">SchoolLMS</span>
          </div>

          {/* Form */}
          <div className="bg-white border-2 border-[#121212] rounded-2xl shadow-brutal-xl p-8">
            <h1 className="text-2xl font-heading font-extrabold text-[#121212] mb-2">
              Sign in to your account
            </h1>
            <p className="text-[#4B5563] mb-8 font-medium">
              Enter your credentials to access the platform
            </p>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" strokeWidth={2.5} />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@school.com"
                    className="pl-12 h-12 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm focus:ring-4 focus:ring-[#B1A6FF]/50 font-medium"
                    data-testid="email-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" strokeWidth={2.5} />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-12 pr-12 h-12 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm focus:ring-4 focus:ring-[#B1A6FF]/50 font-medium"
                    data-testid="password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#121212]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" strokeWidth={2.5} />
                    ) : (
                      <Eye className="w-5 h-5" strokeWidth={2.5} />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 bg-[#B1A6FF] text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-brutal-lg active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                data-testid="login-btn"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>

            {/* Demo Credentials */}
            <div className="mt-8 p-4 bg-[#FDFBF7] border-2 border-[#121212] rounded-xl">
              <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#4B5563] mb-3">
                Demo Credentials
              </p>
              <div className="space-y-2 text-sm font-mono text-[#121212]">
                <p><span className="font-bold">Admin:</span> admin@school.com / admin123</p>
                <p><span className="font-bold">Head Teacher:</span> sarah.johnson@school.com / teacher123</p>
                <p><span className="font-bold">Teacher:</span> john.smith@school.com / teacher123</p>
                <p><span className="font-bold">Student:</span> alice.brown@student.school.com / student123</p>
              </div>
            </div>

            {/* Seed Button */}
            <Button
              type="button"
              variant="outline"
              onClick={handleSeed}
              disabled={seeding}
              className="w-full mt-4 h-10 bg-white text-[#121212] font-bold border-2 border-[#121212] rounded-xl shadow-brutal-sm hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-brutal transition-all"
              data-testid="seed-btn"
            >
              {seeding ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Seeding...
                </>
              ) : (
                'Initialize Demo Data'
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
