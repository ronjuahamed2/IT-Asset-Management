"use client";

import { useState, useEffect, Suspense } from "react";
import { Plus_Jakarta_Sans, JetBrains_Mono, Noto_Sans_Bengali } from "next/font/google";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import LoadingBar from "@/components/LoadingBar";
import LoginScreen from "@/components/LoginScreen";
import BrandLogo from "@/components/BrandLogo";
import { SettingsProvider, useSettings } from "@/context/SettingsContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import "./globals.css";
import { usePathname } from "next/navigation";
import { Loader2, Lock } from "lucide-react";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
});

function AppContent({ children }: { children: React.ReactNode }) {
  const { user, loading, isAuthorized, logout } = useAuth();
  const { settings } = useSettings();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();

  // Close mobile sidebar smoothly on route transition
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  // 1. Initial Authentication Check State
  if (loading) {
    return (
      <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center p-4 space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-white p-2 shadow-2xl flex items-center justify-center animate-pulse">
          <BrandLogo size={48} />
        </div>
        <div className="flex items-center gap-2 text-white/70 text-xs font-bold">
          <Loader2 size={16} className="animate-spin text-mainetti-400" />
          <span>Verifying security credentials...</span>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated State -> Show Branded Login Page First
  if (!user) {
    return <LoginScreen />;
  }

  // 3. Authenticated but Unauthorized User
  if (!isAuthorized) {
    return (
      <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-[32px] p-8 max-w-md w-full shadow-2xl text-center space-y-5 animate-in fade-in">
          <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl mx-auto flex items-center justify-center font-bold">
            <Lock size={26} />
          </div>
          <div>
            <h2 className="text-xl font-black text-gray-900">Access Restricted</h2>
            <p className="text-xs text-gray-500 font-medium mt-1">
              Your account ({user.email}) is not authorized to access the {settings.companyName || "Mainetti IT"} Portal.
            </p>
          </div>
          <div className="p-4 bg-gray-50 rounded-2xl text-xs text-gray-600 font-medium text-left space-y-1">
            <p className="font-bold text-gray-900">How to get access:</p>
            <p>
              Please contact the system administrator (Ronju Ahamed: <span className="font-bold text-mainetti-800">ronjuahamed24@gmail.com</span>) to approve your account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full py-3 px-4 bg-gray-900 hover:bg-black text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
          >
            Sign Out & Switch Account
          </button>
        </div>
      </div>
    );
  }

  // 4. Authorized User -> Render Full Dashboard Application
  return (
    <div className="flex w-full h-screen overflow-hidden">
      <Sidebar 
        isCollapsed={isCollapsed} 
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors">
        <Header onToggleSidebar={() => setIsMobileOpen((prev) => !prev)} />
        <main className="flex-1 overflow-y-auto relative p-4 sm:p-6 lg:p-8 text-slate-900 dark:text-slate-100">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} ${notoBengali.variable}`}
      suppressHydrationWarning
    >
      <head>
        <title>Mainetti IT - Asset & Service Management Portal</title>
        <link rel="icon" href="/assets/aistudio/download_98cde22c.jpg" />
        <meta name="description" content="Mainetti IT comprehensive enterprise asset management, hardware tracking, software licensing, and ticketing service desk." />
      </head>
      <body className="font-sans antialiased bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen transition-colors" suppressHydrationWarning>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <SettingsProvider>
                <ErrorBoundary>
                  <Suspense fallback={null}>
                    <LoadingBar />
                  </Suspense>
                  <AppContent>{children}</AppContent>
                </ErrorBoundary>
              </SettingsProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
