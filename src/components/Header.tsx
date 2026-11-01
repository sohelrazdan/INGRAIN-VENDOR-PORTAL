import React from 'react';
import { ShieldCheck, LogOut, LayoutDashboard, FileText } from 'lucide-react';

interface HeaderProps {
  isAdmin: boolean;
  adminEmail: string | null;
  onOpenAdminLogin: () => void;
  onLogout: () => void;
  currentView: 'portal' | 'dashboard';
  onViewChange: (view: 'portal' | 'dashboard') => void;
}

export const Header: React.FC<HeaderProps> = ({
  isAdmin,
  adminEmail,
  onOpenAdminLogin,
  onLogout,
  currentView,
  onViewChange,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-xs">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Left: Plain Text Heading */}
        <div
          onClick={() => onViewChange('portal')}
          className="cursor-pointer select-none"
        >
          <span className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-[#34383B] whitespace-nowrap">
            INGRAIN VENDOR PORTAL
          </span>
        </div>

        {/* Right: Admin Login or Admin Session Controls */}
        <div className="flex items-center gap-3">
          {isAdmin ? (
            <div className="flex items-center gap-2 sm:gap-3">
              {currentView === 'dashboard' ? (
                <button
                  type="button"
                  onClick={() => onViewChange('portal')}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#34383B] hover:text-[#FF7900] bg-gray-100 hover:bg-gray-200/80 px-3.5 py-2 rounded-lg transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>Registration Form</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onViewChange('dashboard')}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white bg-[#34383B] hover:bg-[#25282a] px-3.5 py-2 rounded-lg transition-colors shadow-xs"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#FF7900]" />
                  <span>Vendor Dashboard</span>
                </button>
              )}

              <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-[#FF7900]/10 border border-[#FF7900]/25 rounded-lg text-xs font-medium text-[#34383B]">
                <ShieldCheck className="w-4 h-4 text-[#FF7900]" />
                <span className="truncate max-w-[170px]">{adminEmail || 'Admin'}</span>
              </div>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 text-xs sm:text-sm text-gray-500 hover:text-red-600 px-2.5 py-2 rounded-lg transition-colors hover:bg-red-50"
                title="Logout Admin"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#34383B] hover:text-[#FF7900] border border-[#34383B]/20 hover:border-[#FF7900] px-4 py-2 rounded-lg transition-all shadow-xs hover:shadow-sm bg-white"
            >
              <ShieldCheck className="w-4 h-4 text-[#FF7900]" />
              <span>Admin Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
