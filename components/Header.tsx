"use client";

import { Search, Bell, Menu, User, Settings, LogOut, LogIn, X, CheckCircle2, AlertTriangle, ShieldCheck, Building2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { cn } from "@/lib/utils";

interface HeaderProps {
  onToggleSidebar: () => void;
}

export default function Header({ onToggleSidebar }: HeaderProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const { user, signIn, logout, isAdmin, authError, clearAuthError } = useAuth();
  const { settings, activeSisterConcern, setActiveSisterConcern } = useSettings();
  const router = useRouter();

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signIn();
    } catch {
      // Error message is set in authError
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      setIsProfileOpen(false);
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const navigateTo = (path: string) => {
    setIsProfileOpen(false);
    setIsNotificationsOpen(false);
    router.push(path);
  };

  const userDisplayName = user?.displayName || "Ronju Ahamed";
  const userEmail = user?.email || "ronjuahamed24@gmail.com";
  const userInitials = userDisplayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30">
      {/* Left Area: Mobile Hamburger Button & Quick Search */}
      <div className="flex items-center gap-3">
        <button 
          onClick={onToggleSidebar}
          aria-label="Open Navigation Menu"
          className="p-2.5 text-gray-600 hover:text-mainetti-800 hover:bg-mainetti-50 active:bg-mainetti-100 rounded-2xl transition-all lg:hidden active:scale-95 cursor-pointer"
        >
          <Menu size={22} />
        </button>

        <div className="flex items-center gap-2 lg:hidden">
          <div className="w-8 h-8 rounded-lg border border-gray-100 bg-white p-0.5 shadow-xs flex items-center justify-center overflow-hidden">
            <Image 
              src="/assets/aistudio/download_98cde22c.jpg" 
              alt="Mainetti IT Logo" 
              width={26} 
              height={26} 
              className="object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="text-sm font-black text-gray-900 tracking-tight">Mainetti IT</span>
        </div>

        <div className="relative hidden md:block w-72 lg:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text"
            placeholder="Quick search assets, tickets, or licenses..."
            className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-transparent rounded-2xl text-xs sm:text-sm font-medium focus:bg-white focus:border-mainetti-300 focus:ring-4 focus:ring-mainetti-50 outline-none transition-all"
          />
        </div>
      </div>

      {/* Center/Right Area: Sister Concern Switcher, Notifications & User Profile */}
      <div className="flex items-center gap-2.5 sm:gap-4">
        {/* Sister Concern Switcher Dropdown */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-2xl transition-all shadow-2xs">
          <Building2 size={16} className="text-mainetti-800 shrink-0" />
          <div className="flex flex-col text-left">
            <span className="text-[9px] font-black uppercase text-gray-400 tracking-wider hidden sm:block">Sister Concern</span>
            <select
              value={activeSisterConcern}
              onChange={(e) => setActiveSisterConcern(e.target.value)}
              className="bg-transparent text-xs font-bold text-gray-800 outline-none cursor-pointer pr-1 truncate max-w-[140px] sm:max-w-[200px]"
              title="Filter by Company / Sister Concern"
            >
              <option value="All">All Sister Concerns</option>
              {(settings.sisterConcerns || []).map((sc) => (
                <option key={sc.id} value={sc.name}>
                  {sc.name} ({sc.code})
                </option>
              ))}
            </select>
          </div>
        </div>
        {/* Notifications Dropdown */}
        <div className="relative">
          <button 
            onClick={() => {
              setIsNotificationsOpen(prev => !prev);
              setIsProfileOpen(false);
            }}
            aria-label="View notifications"
            className={cn(
              "relative p-2.5 rounded-2xl transition-all cursor-pointer active:scale-95",
              isNotificationsOpen 
                ? "bg-mainetti-50 text-mainetti-800" 
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
            )}
          >
            <Bell size={21} />
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-mainetti-700 border-2 border-white rounded-full"></span>
          </button>

          {isNotificationsOpen && (
            <>
              {/* Backdrop */}
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setIsNotificationsOpen(false)}
              />
              
              {/* Dropdown Menu */}
              <div className="absolute top-full right-0 mt-3 w-80 sm:w-96 bg-white border border-gray-100 rounded-3xl shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3">
                  <h4 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                    <Bell size={16} className="text-mainetti-800" /> Notifications
                  </h4>
                  <span className="text-[10px] font-black uppercase text-mainetti-800 bg-mainetti-50 px-2 py-0.5 rounded-full">
                    2 New
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[300px] overflow-y-auto">
                  <div 
                    onClick={() => navigateTo("/assets")}
                    className="p-3 bg-mainetti-50/60 hover:bg-mainetti-50 rounded-2xl transition-all cursor-pointer border border-mainetti-100/60 space-y-1"
                  >
                    <p className="text-[11px] font-black text-mainetti-800 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle size={13} /> Warranty Expiry Notice
                    </p>
                    <p className="text-xs text-gray-700 font-medium">
                      MacBook Pro M2 warranty expires in 15 days. Review coverage status.
                    </p>
                  </div>

                  <div 
                    onClick={() => navigateTo("/software")}
                    className="p-3 bg-amber-50/60 hover:bg-amber-50 rounded-2xl transition-all cursor-pointer border border-amber-100/60 space-y-1"
                  >
                    <p className="text-[11px] font-black text-amber-700 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck size={13} /> License Compliance
                    </p>
                    <p className="text-xs text-gray-700 font-medium">
                      Adobe Creative Cloud has reached 90% seat allocation threshold.
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 mt-3 text-center">
                  <button 
                    onClick={() => navigateTo("/tickets")}
                    className="text-xs font-bold text-mainetti-800 hover:text-mainetti-950 transition-colors"
                  >
                    View All Support Tickets & Alert Logs →
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="h-6 w-px bg-gray-200"></div>

        {/* User Account / Profile Menu */}
        <div className="relative">
          {user ? (
            <>
              <button 
                onClick={() => {
                  setIsProfileOpen(prev => !prev);
                  setIsNotificationsOpen(false);
                }}
                aria-label="Open profile menu"
                className={cn(
                  "flex items-center gap-3 p-1.5 rounded-2xl transition-all cursor-pointer active:scale-95",
                  isProfileOpen ? "bg-gray-100" : "hover:bg-gray-50"
                )}
              >
                <div className="w-10 h-10 rounded-2xl bg-mainetti-800 text-white flex items-center justify-center font-black text-sm shadow-md shadow-mainetti-950/25">
                  {userInitials}
                </div>
                <div className="hidden lg:block text-left pr-1">
                  <p className="text-sm font-bold text-gray-900 leading-tight">{userDisplayName}</p>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{isAdmin ? "Administrator" : "Staff"}</p>
                </div>
              </button>

              {isProfileOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setIsProfileOpen(false)}
                  />
                  <div className="absolute top-full right-0 mt-3 w-64 bg-white border border-gray-100 rounded-3xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="p-3.5 border-b border-gray-100 mb-1">
                      <p className="text-sm font-bold text-gray-900 truncate">{userDisplayName}</p>
                      <p className="text-xs text-gray-400 truncate">{userEmail}</p>
                      <span className="inline-block mt-1 text-[10px] font-black text-mainetti-800 bg-mainetti-50 px-2 py-0.5 rounded-md uppercase tracking-wider">
                        {isAdmin ? "Admin Role" : "User Access"}
                      </span>
                    </div>

                    <button 
                      onClick={() => navigateTo("/settings?tab=security")}
                      className="flex items-center gap-3 w-full px-3.5 py-2.5 text-xs font-bold text-gray-700 hover:bg-mainetti-50/70 hover:text-mainetti-950 rounded-xl transition-all cursor-pointer active:scale-98"
                    >
                      <User size={16} className="text-gray-400" />
                      My Profile
                    </button>

                    <button 
                      onClick={() => navigateTo("/settings")}
                      className="flex items-center gap-3 w-full px-3.5 py-2.5 text-xs font-bold text-gray-700 hover:bg-mainetti-50/70 hover:text-mainetti-950 rounded-xl transition-all cursor-pointer active:scale-98"
                    >
                      <Settings size={16} className="text-gray-400" />
                      Account Settings
                    </button>

                    <div className="h-px bg-gray-100 my-1 mx-2"></div>

                    <button 
                      onClick={handleSignOut}
                      className="flex items-center gap-3 w-full px-3.5 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer active:scale-98"
                    >
                      <LogOut size={16} />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <button 
              onClick={handleSignIn}
              disabled={isSigningIn}
              className="flex items-center gap-2 px-5 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-mainetti-950/25 active:scale-95 cursor-pointer disabled:opacity-60"
            >
              <LogIn size={16} className={isSigningIn ? "animate-pulse" : ""} />
              <span>{isSigningIn ? "Signing In..." : "Sign In"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Auth Error Guidance Dialog */}
      {authError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
                <AlertTriangle size={20} />
              </div>
              <button 
                onClick={clearAuthError}
                className="p-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <h3 className="text-base font-black text-gray-900">Sign-In Notice</h3>
              <p className="text-xs text-gray-600 font-medium mt-1.5 leading-relaxed">
                {authError}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <a 
                href="https://console.firebase.google.com/project/ai-studio-applet-webapp-d8fad/authentication/settings" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl font-bold text-xs uppercase tracking-wider text-center transition-all shadow-sm"
              >
                Open Firebase Console Settings
              </a>
              <button 
                onClick={clearAuthError}
                className="w-full py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
