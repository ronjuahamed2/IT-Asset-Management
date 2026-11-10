"use client";

import { useState, useEffect, Suspense } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import LoadingBar from "@/components/LoadingBar";
import { SettingsProvider } from "@/context/SettingsContext";
import { AuthProvider } from "@/context/AuthContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import "./globals.css";
import { usePathname } from "next/navigation";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();

  // Close mobile sidebar smoothly on route transition
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Mainetti IT - Asset & Service Management Portal</title>
        <link rel="icon" href="/assets/aistudio/download_98cde22c.jpg" />
        <meta name="description" content="Mainetti IT comprehensive enterprise asset management, hardware tracking, software licensing, and ticketing service desk." />
      </head>
      <body className="font-sans antialiased bg-gray-50 text-gray-900 flex h-screen overflow-hidden" suppressHydrationWarning>
        <AuthProvider>
          <SettingsProvider>
            <ErrorBoundary>
              <Suspense fallback={null}>
                <LoadingBar />
              </Suspense>
              
              <Sidebar 
                isCollapsed={isCollapsed} 
                onToggleCollapse={() => setIsCollapsed(prev => !prev)}
                isMobileOpen={isMobileOpen}
                onCloseMobile={() => setIsMobileOpen(false)}
              />

              <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
                <Header onToggleSidebar={() => setIsMobileOpen(prev => !prev)} />
                <main className="flex-1 overflow-y-auto relative p-4 sm:p-6 lg:p-8">
                  {children}
                </main>
              </div>
            </ErrorBoundary>
          </SettingsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
