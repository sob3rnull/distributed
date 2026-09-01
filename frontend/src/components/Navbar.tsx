import React, { useState, useRef, useEffect } from 'react';
import { Gavel, Plus, Sparkles, Activity, Layers, User as UserIcon, Shield, LogOut, ChevronDown, Wallet, LogIn, UserPlus } from 'lucide-react';
import { User } from '../types';

interface NavbarProps {
  activeTab: 'auctions' | 'analytics' | 'architecture';
  setActiveTab: (tab: 'auctions' | 'analytics' | 'architecture') => void;
  currentUser: User | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onLogout: () => void;
  onOpenCreate: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onOpenAuth,
  onLogout,
  onOpenCreate,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isManager = currentUser?.role === 'MANAGER';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#070a14]/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Logo */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('auctions')}>
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Gavel className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
                NovaAuction
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                gRPC • Sharded
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Distributed Auction & Real-Time Bidding</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 p-1 bg-slate-900/60 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('auctions')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'auctions'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Activity className="w-4 h-4" />
            Live Auctions
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'analytics'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Sparkles className="w-4 h-4 text-pink-400" />
            PySpark Analytics
          </button>

          <button
            onClick={() => setActiveTab('architecture')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'architecture'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Layers className="w-4 h-4 text-emerald-400" />
            Architecture
          </button>
        </nav>

        {/* Right Section: Auth State & Action Button */}
        <div className="flex items-center gap-3">
          
          {/* If Logged In: User Profile Dropdown */}
          {currentUser ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2.5 p-1.5 pr-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 transition-all text-left"
              >
                {/* Avatar Icon */}
                <div className={`h-8 w-8 rounded-xl flex items-center justify-center font-bold text-xs shadow-md ${
                  isManager
                    ? 'bg-gradient-to-tr from-purple-600 to-pink-600 text-white'
                    : 'bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white'
                }`}>
                  {currentUser.username.charAt(0).toUpperCase()}
                </div>

                <div className="hidden sm:block">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs text-white leading-tight truncate max-w-[110px]">
                      {currentUser.username}
                    </span>
                    <span className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded font-mono ${
                      isManager
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}>
                      {currentUser.role}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block font-mono">
                    {isManager ? 'Auctioneer' : `$${currentUser.balance.toLocaleString()}`}
                  </span>
                </div>

                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Account Dropdown Menu */}
              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 glass-card rounded-2xl border border-slate-700/80 shadow-2xl p-2 z-50 animate-fadeIn">
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 mb-2">
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`h-7 w-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                        isManager ? 'bg-purple-500/20 text-purple-300' : 'bg-indigo-500/20 text-indigo-300'
                      }`}>
                        {isManager ? <Shield className="w-4 h-4" /> : <UserIcon className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="font-bold text-xs text-white">{currentUser.full_name}</div>
                        <div className="text-[10px] text-slate-400">@{currentUser.username}</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between">
                      <span>Permissions:</span>
                      <span className="font-semibold text-white">
                        {isManager ? 'Full Auctioneer Admin' : 'Active Bidder'}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => { setDropdownOpen(false); onOpenAuth('login'); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-xl transition-all"
                  >
                    <UserIcon className="w-4 h-4 text-indigo-400" />
                    Switch Account
                  </button>

                  <button
                    onClick={() => { setDropdownOpen(false); onLogout(); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition-all"
                  >
                    <LogOut className="w-4 h-4" />
                    Log Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenAuth('login')}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-200 transition-all"
              >
                <LogIn className="w-3.5 h-3.5 text-indigo-400" />
                Sign In
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md shadow-indigo-600/30"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Sign Up
              </button>
            </div>
          )}

          {/* Create Auction Button */}
          <button
            onClick={onOpenCreate}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all transform hover:-translate-y-0.5 active:translate-y-0 shadow-lg ${
              isManager
                ? 'bg-gradient-to-r from-purple-500 via-indigo-600 to-pink-500 text-white shadow-purple-500/25'
                : 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-indigo-500/25'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">
              {isManager ? 'Publish Auction' : 'Create Auction'}
            </span>
          </button>

        </div>

      </div>
    </header>
  );
};
