/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { VendorRegistrationForm } from './components/VendorRegistrationForm';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginModal } from './components/AdminLoginModal';

export default function App() {
  const [currentView, setCurrentView] = useState<'portal' | 'dashboard'>('portal');
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);

  // Check saved session on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('ingrain_admin_token');
    const savedEmail = localStorage.getItem('ingrain_admin_email');

    if (savedToken) {
      fetch('/api/admin/verify', {
        headers: {
          Authorization: `Bearer ${savedToken}`,
        },
      })
        .then((res) => {
          if (res.ok) {
            setAuthToken(savedToken);
            setIsAdmin(true);
            setAdminEmail(savedEmail || 'kiran@ingrainarchitects.com');
          } else {
            localStorage.removeItem('ingrain_admin_token');
            localStorage.removeItem('ingrain_admin_email');
          }
        })
        .catch(() => {
          // Keep offline or fail gracefully
        });
    }
  }, []);

  const handleLoginSuccess = (token: string, email: string) => {
    setAuthToken(token);
    setIsAdmin(true);
    setAdminEmail(email);
    localStorage.setItem('ingrain_admin_token', token);
    localStorage.setItem('ingrain_admin_email', email);
    setCurrentView('dashboard');
  };

  const handleLogout = async () => {
    if (authToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });
      } catch (e) {
        // ignore
      }
    }
    localStorage.removeItem('ingrain_admin_token');
    localStorage.removeItem('ingrain_admin_email');
    setAuthToken(null);
    setIsAdmin(false);
    setAdminEmail(null);
    setCurrentView('portal');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-[#34383B] selection:bg-[#FF7900] selection:text-white">
      {/* Universal Header */}
      <Header
        isAdmin={isAdmin}
        adminEmail={adminEmail}
        onOpenAdminLogin={() => setIsAdminLoginOpen(true)}
        onLogout={handleLogout}
        currentView={currentView}
        onViewChange={(view) => setCurrentView(view)}
      />

      {/* Main View Area */}
      <main className="flex-1 pb-16">
        {currentView === 'dashboard' && isAdmin && authToken ? (
          <AdminDashboard
            authToken={authToken}
            onLogout={handleLogout}
            onBackToPortal={() => setCurrentView('portal')}
          />
        ) : (
          <VendorRegistrationForm />
        )}
      </main>

      {/* Professional Footer */}
      <footer className="bg-white border-t border-gray-200/80 py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-[#34383B] tracking-wider font-['Plus_Jakarta_Sans',sans-serif]">
              INGRAIN
            </span>
            <span>•</span>
            <span>Vendor Registration Portal</span>
          </div>

          <div className="flex items-center gap-6">
            <span>© {new Date().getFullYear()} INGRAIN. All rights reserved.</span>
          </div>
        </div>
      </footer>

      {/* Admin Login Dialog */}
      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}
