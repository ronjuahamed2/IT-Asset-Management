"use client";

import { useState } from "react";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { 
  ShieldCheck, 
  Lock, 
  User as UserIcon, 
  Eye, 
  EyeOff, 
  AlertTriangle, 
  CheckCircle2, 
  Loader2, 
  LogIn, 
  KeyRound,
  Sparkles
} from "lucide-react";

export default function LoginScreen() {
  const { loginWithCredentials, signIn, authError, clearAuthError } = useAuth();
  const { settings } = useSettings();
  const brandName = settings.companyName || "Mainetti IT";
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) return;

    setIsLoggingIn(true);
    try {
      await loginWithCredentials(identifier, password);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleSigningIn(true);
    try {
      await signIn();
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const fillDefaultAdmin = () => {
    setIdentifier("admin");
    setPassword("admin123456");
    clearAuthError();
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-900 via-[#1e0710] to-slate-950 flex flex-col justify-between p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-mainetti-900/20 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-emerald-900/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Top Header Bar */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between z-10 py-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white p-1 shadow-md border border-white/20 flex items-center justify-center overflow-hidden">
            <Image 
              src="/assets/aistudio/download_98cde22c.jpg" 
              alt={`${brandName} Logo`} 
              width={34} 
              height={34} 
              className="object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <span className="text-white font-black text-sm tracking-tight block">{brandName}</span>
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-300">
              {settings.portalSubtitle || "Enterprise Systems"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-white/80 text-[11px] font-bold backdrop-blur-md">
          <ShieldCheck size={14} className="text-emerald-400" />
          <span>RBAC Security Active</span>
        </div>
      </header>

      {/* Center Auth Card */}
      <main className="w-full max-w-md mx-auto my-auto z-10 py-6">
        <div className="bg-white/95 backdrop-blur-xl rounded-[36px] p-7 sm:p-9 shadow-2xl shadow-black/50 border border-white/20 space-y-6 animate-in fade-in zoom-in-95 duration-200">
          {/* Logo & Headline */}
          <div className="text-center space-y-2">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-white border border-gray-100 p-2 shadow-lg shadow-mainetti-950/10 flex items-center justify-center">
              <Image 
                src="/assets/aistudio/download_98cde22c.jpg" 
                alt={brandName} 
                width={52} 
                height={52} 
                className="object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                IT Asset Portal Login
              </h1>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                Sign in with your admin-assigned credentials
              </p>
            </div>
          </div>

          {/* Auth Error Banner if present */}
          {authError && (
            <div className="p-3.5 bg-red-50 text-red-800 rounded-2xl text-xs font-semibold border border-red-200 space-y-2 animate-in fade-in">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={17} className="text-red-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{authError}</p>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-red-100 text-[11px]">
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="font-bold text-red-700 hover:text-red-900 cursor-pointer ml-auto"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Primary Form: Username & Password Login */}
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-gray-700 uppercase tracking-wider block">
                Username or Corporate Email
              </label>
              <div className="relative">
                <UserIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. admin or john@mainetti.com"
                  autoComplete="username"
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-bold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400 placeholder:font-normal"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-black text-gray-700 uppercase tracking-wider block">
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  className="w-full pl-11 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-bold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400 placeholder:font-normal"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1 cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3.5 px-6 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-mainetti-950/25 flex items-center justify-center gap-2.5 active:scale-98 cursor-pointer disabled:opacity-60"
            >
              {isLoggingIn ? (
                <Loader2 size={16} className="animate-spin text-white" />
              ) : (
                <LogIn size={16} />
              )}
              <span>{isLoggingIn ? "Authenticating..." : "Sign In to System"}</span>
            </button>
          </form>

          {/* Quick Admin Helper Box */}
          <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-gray-600">
              <KeyRound size={15} className="text-mainetti-800 shrink-0" />
              <div>
                <p className="text-[11px] font-bold text-gray-900">Initial Super Admin Login</p>
                <p className="text-[10px] text-gray-400">User: <code className="font-mono text-gray-700 font-bold">admin</code> | Pass: <code className="font-mono text-gray-700 font-bold">admin123456</code></p>
              </div>
            </div>
            <button
              type="button"
              onClick={fillDefaultAdmin}
              className="text-[10px] font-black uppercase text-mainetti-800 hover:text-mainetti-950 bg-white px-2.5 py-1 rounded-lg border border-gray-200 shadow-2xs hover:border-mainetti-300 transition-all cursor-pointer"
            >
              Auto Fill
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-gray-200"></div>
            <span className="bg-white px-3 text-[10px] font-black text-gray-400 uppercase tracking-widest absolute">
              or
            </span>
          </div>

          {/* Google SSO Button Alternative */}
          <div>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isGoogleSigningIn}
              className="w-full py-3 px-4 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 hover:border-gray-300 rounded-2xl font-bold text-xs transition-all shadow-2xs flex items-center justify-center gap-2.5 active:scale-98 cursor-pointer disabled:opacity-60"
            >
              {isGoogleSigningIn ? (
                <Loader2 size={16} className="animate-spin text-mainetti-800" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
              )}
              <span>{isGoogleSigningIn ? "Connecting to Google..." : "Sign In with Google Account"}</span>
            </button>
          </div>

          {/* Security Features */}
          <div className="pt-2 border-t border-gray-100 flex items-center justify-center gap-4 text-[10px] font-bold text-gray-400">
            <span className="flex items-center gap-1">
              <CheckCircle2 size={12} className="text-emerald-600" />
              Role Gated
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <CheckCircle2 size={12} className="text-emerald-600" />
              Admin Controlled
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <CheckCircle2 size={12} className="text-emerald-600" />
              AES Encrypted
            </span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-6xl mx-auto text-center z-10 py-2">
        <p className="text-[11px] text-white/50 font-medium">
          &copy; {new Date().getFullYear()} {brandName} Corporate Infrastructure. Authorized Personnel Only.
        </p>
      </footer>
    </div>
  );
}
