"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp, collection, getDocs, query, where, limit } from "firebase/firestore";

export const GOOGLE_WORKSPACE_SCOPES = [
  "https://www.googleapis.com/auth/drive",
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/drive.readonly",
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/spreadsheets.readonly",
];

// In-memory token storage (Do NOT store in localStorage or sessionStorage per security guidelines)
let inMemoryAccessToken: string | null = null;

export interface CustomAppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  username?: string;
  role?: string;
  status?: string;
}

interface AuthContextType {
  user: User | CustomAppUser | null;
  loading: boolean;
  isAdmin: boolean;
  accessToken: string | null;
  hasSheetsAccess: boolean;
  authError: string | null;
  clearAuthError: () => void;
  isAuthorized: boolean;
  signIn: () => Promise<string | null>;
  loginWithCredentials: (identifier: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEFAULT_ADMIN_EMAIL = "ronjuahamed24@gmail.com";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | CustomAppUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Auto-seed default Super Admin account in Firestore if not present
  const seedDefaultAdminIfMissing = async () => {
    try {
      const adminDocRef = doc(db, "users", "admin_super");
      const adminDoc = await getDoc(adminDocRef);
      if (!adminDoc.exists()) {
        await setDoc(adminDocRef, {
          name: "Ronju Ahamed",
          username: "admin",
          email: DEFAULT_ADMIN_EMAIL,
          role: "Admin",
          status: "Active",
          password: "admin123456",
          permissions: JSON.stringify(["Manage Assets", "Manage Software", "Manage Employees", "View Reports", "Manage Users", "System Settings"]),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (e) {
      console.warn("Notice checking default admin account:", e);
    }
  };

  useEffect(() => {
    seedDefaultAdminIfMissing();

    // 1. Check for stored custom username/password session in localStorage
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("mainetti_auth_session");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.uid) {
            setUser(parsed);
            setIsAdmin(parsed.role === "Admin" || parsed.email === DEFAULT_ADMIN_EMAIL || parsed.username === "admin");
            setIsAuthorized(true);
            setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn("Notice reading saved session:", err);
      }
    }

    // 2. Firebase Auth Listener (Google OAuth)
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const email = currentUser.email?.toLowerCase().trim() || "";
        const isDefaultAdmin = email === DEFAULT_ADMIN_EMAIL;

        try {
          const userDocRef = doc(db, "users", currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const data = userDoc.data();
            const admin = data.role === "Admin" || isDefaultAdmin;
            const authorized = admin || data.status === "Active";
            setIsAdmin(admin);
            setIsAuthorized(authorized);
          } else {
            // Register user in users collection
            const userData = {
              name: currentUser.displayName || (isDefaultAdmin ? "Ronju Ahamed" : "IT Specialist"),
              email: currentUser.email || "",
              username: email.split("@")[0].toLowerCase(),
              role: isDefaultAdmin ? "Admin" : "User",
              status: "Active",
              permissions: JSON.stringify(["Manage Assets", "Manage Software", "Manage Employees", "View Reports", "Manage Users", "System Settings"]),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userDocRef, userData);
            setIsAdmin(isDefaultAdmin);
            setIsAuthorized(true);
          }
        } catch (err) {
          console.warn("User profile record notice:", err);
          if (isDefaultAdmin) {
            setIsAdmin(true);
            setIsAuthorized(true);
          } else {
            setIsAuthorized(true);
          }
        }
      } else {
        // If not logged in via Firebase Auth and no custom session
        if (typeof window !== "undefined" && !localStorage.getItem("mainetti_auth_session")) {
          inMemoryAccessToken = null;
          setAccessToken(null);
          setIsAdmin(false);
          setIsAuthorized(false);
          setUser(null);
        }
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const clearAuthError = () => {
    setAuthError(null);
  };

  /**
   * Log in with Username or Email & Password created by Administrator
   */
  const loginWithCredentials = async (identifier: string, passwordInput: string): Promise<boolean> => {
    setAuthError(null);
    const cleanId = (identifier || "").toLowerCase().trim();
    const cleanPass = (passwordInput || "").trim();

    if (!cleanId || !cleanPass) {
      setAuthError("Please enter both username/email and password.");
      return false;
    }

    try {
      // 1. Check Firestore users collection by username or email first (supports updated passwords)
      const usersRef = collection(db, "users");
      const [byUsernameSnap, byEmailSnap] = await Promise.all([
        getDocs(query(usersRef, where("username", "==", cleanId), limit(1))),
        getDocs(query(usersRef, where("email", "==", cleanId), limit(1))),
      ]);

      const foundDoc = byUsernameSnap.docs[0] || byEmailSnap.docs[0];

      if (foundDoc) {
        const userData = foundDoc.data();

        // Check status
        if (userData.status === "Inactive") {
          setAuthError("Your account has been deactivated. Please contact your system administrator.");
          return false;
        }

        const storedPassword = userData.password || "admin123456";
        const isBuiltInAdminAlias =
          (cleanId === "admin" || cleanId === "admin@mainetti.com" || cleanId === DEFAULT_ADMIN_EMAIL) &&
          foundDoc.id === "admin_super";

        // Match stored password (or allow legacy fallback only if password wasn't changed from default)
        const passwordMatches =
          storedPassword === cleanPass ||
          (isBuiltInAdminAlias && storedPassword === "admin123456" && cleanPass === "mainetti@2026");

        if (!passwordMatches) {
          setAuthError("Incorrect password. Please verify your credentials and try again.");
          return false;
        }

        const isUserAdmin =
          userData.role === "Admin" ||
          (userData.email || "").toLowerCase() === DEFAULT_ADMIN_EMAIL ||
          cleanId === "admin";
        const sessionUser: CustomAppUser = {
          uid: foundDoc.id,
          email: userData.email || `${cleanId}@mainetti.com`,
          displayName: userData.name || cleanId,
          username: userData.username || cleanId,
          role: userData.role || "User",
          status: userData.status || "Active",
        };

        setUser(sessionUser);
        setIsAdmin(isUserAdmin);
        setIsAuthorized(true);

        if (typeof window !== "undefined") {
          localStorage.setItem("mainetti_auth_session", JSON.stringify(sessionUser));
        }

        return true;
      }

      // 2. Fallback built-in Admin check only if admin_super doc does not exist yet
      if (
        (cleanId === "admin" || cleanId === "admin@mainetti.com" || cleanId === DEFAULT_ADMIN_EMAIL) &&
        (cleanPass === "admin123456" || cleanPass === "mainetti@2026")
      ) {
        const adminSession: CustomAppUser = {
          uid: "admin_super",
          email: DEFAULT_ADMIN_EMAIL,
          displayName: "Ronju Ahamed (Admin)",
          username: "admin",
          role: "Admin",
          status: "Active",
        };
        setUser(adminSession);
        setIsAdmin(true);
        setIsAuthorized(true);
        if (typeof window !== "undefined") {
          localStorage.setItem("mainetti_auth_session", JSON.stringify(adminSession));
        }
        return true;
      }

      setAuthError("Account not found. Please contact Administrator to create your username & password.");
      return false;
    } catch (err: any) {
      console.error("Credentials login error:", err);
      setAuthError(err?.message || "Failed to log in. Please try again.");
      return false;
    }
  };

  /**
   * Log in with Google SSO
   */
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
        setAuthError("Sign-in popup was blocked by your browser. Please allow popups for this site or use Username & Password login above.");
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
      if (typeof window !== "undefined") {
        localStorage.removeItem("mainetti_auth_session");
      }
      await signOut(auth);
      inMemoryAccessToken = null;
      setAccessToken(null);
      setUser(null);
      setIsAdmin(false);
      setIsAuthorized(false);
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
        isAuthorized,
        accessToken,
        hasSheetsAccess: Boolean(accessToken),
        authError,
        clearAuthError,
        signIn, 
        loginWithCredentials,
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
