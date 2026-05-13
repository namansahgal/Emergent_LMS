import React from 'react';
import { Bell, Search, Menu } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const Header = ({ title, onMenuClick }) => {
  const { user } = useAuth();

  return (
    <header className="bg-white/80 backdrop-blur-xl border-b-2 border-[#121212] sticky top-0 z-50 px-6 py-4" data-testid="header">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Mobile menu button */}
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 hover:bg-[#FDFBF7] rounded-lg border-2 border-transparent hover:border-[#121212] transition-all"
            data-testid="mobile-menu-btn"
          >
            <Menu className="w-6 h-6" strokeWidth={2.5} />
          </button>
          
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-[#121212] tracking-tight">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {/* Search (hidden on mobile) */}
          <div className="hidden md:flex items-center gap-2 bg-white border-2 border-[#121212] rounded-xl px-4 py-2 shadow-brutal-sm">
            <Search className="w-5 h-5 text-[#4B5563]" strokeWidth={2.5} />
            <input
              type="text"
              placeholder="Search..."
              className="bg-transparent outline-none w-40 lg:w-60 text-[#121212] placeholder:text-[#9CA3AF] font-medium"
              data-testid="search-input"
            />
          </div>

          {/* Notifications */}
          <button
            className="relative p-2 bg-white border-2 border-[#121212] rounded-xl shadow-brutal-sm hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-brutal transition-all"
            data-testid="notifications-btn"
          >
            <Bell className="w-5 h-5 text-[#121212]" strokeWidth={2.5} />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#FF9B9B] border-2 border-[#121212] rounded-full text-xs font-bold flex items-center justify-center">
              3
            </span>
          </button>

          {/* User Avatar */}
          <div className="hidden sm:flex items-center gap-3 bg-white border-2 border-[#121212] rounded-xl px-4 py-2 shadow-brutal-sm">
            <div className="w-8 h-8 bg-[#B1A6FF] border-2 border-[#121212] rounded-lg flex items-center justify-center font-bold text-[#121212]">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <span className="font-bold text-[#121212]">{user?.name?.split(' ')[0]}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
