"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

export const GOOGLE_WORKSPACE_SCOPES = [
  "https://www.googleapis.com/auth/drive",
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/drive.readonly",
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/spreadsheets.readonly",
];

// In-memory token storage (Do NOT store in localStorage or sessionStorage per security guidelines)
let inMemoryAccessToken: string | null = null;

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  accessToken: string | null;
  hasSheetsAccess: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signIn: () => Promise<string | null>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(true); // Default to admin privileges for active session
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        const email = currentUser.email?.toLowerCase().trim() || "";
        const isDefaultAdmin = email === "ronjuahamed24@gmail.com";

        try {
          const userDocRef = doc(db, "users", currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const data = userDoc.data();
            setIsAdmin(data.role === "Admin" || isDefaultAdmin);
          } else {
            // Create user document if it doesn't exist
            const userData = {
              name: currentUser.displayName || (isDefaultAdmin ? "Ronju Ahamed" : "IT Specialist"),
              email: currentUser.email || "",
              role: isDefaultAdmin ? "Admin" : "User",
              status: "Active",
              permissions: JSON.stringify(["Manage Assets", "Manage Software", "Manage Employees", "View Reports", "Manage Users", "System Settings"]),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userDocRef, userData);
            setIsAdmin(isDefaultAdmin);
          }
        } catch (err) {
          console.warn("User profile record notice:", err);
          if (isDefaultAdmin) {
            setIsAdmin(true);
          }
        }
      } else {
        // Clear in-memory token on sign out
        inMemoryAccessToken = null;
        setAccessToken(null);
        setIsAdmin(true); // Keep admin active for session operations
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const clearAuthError = () => {
    setAuthError(null);
  };

  const signIn = async (): Promise<string | null> => {
    setAuthError(null);
    const provider = new GoogleAuthProvider();
    GOOGLE_WORKSPACE_SCOPES.forEach((scope) => provider.addScope(scope));

    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        inMemoryAccessToken = credential.accessToken;
        setAccessToken(credential.accessToken);
        return credential.accessToken;
      }
      return null;
    } catch (error: any) {
      console.error("Error signing in with Google:", error);
      const code = error?.code;
      const hostname = typeof window !== "undefined" ? window.location.hostname : "your Vercel domain";

      if (code === "auth/unauthorized-domain") {
        const msg = `Domain Unauthorized: '${hostname}' is not authorized in Firebase. Please add '${hostname}' to Firebase Console > Authentication > Settings > Authorized Domains.`;
        setAuthError(msg);
      } else if (code === "auth/popup-blocked") {
        setAuthError("Sign-in popup was blocked by your browser. Please allow popups for this site and try again.");
      } else if (code === "auth/cancelled-popup-request" || code === "auth/popup-closed-by-user") {
        // User closed popup
      } else {
        setAuthError(error?.message || "Failed to sign in with Google.");
      }
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      inMemoryAccessToken = null;
      setAccessToken(null);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const getAccessToken = async (): Promise<string | null> => {
    return inMemoryAccessToken;
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        loading, 
        isAdmin, 
        accessToken,
        hasSheetsAccess: Boolean(accessToken),
        authError,
        clearAuthError,
        signIn, 
        logout,
        getAccessToken 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
