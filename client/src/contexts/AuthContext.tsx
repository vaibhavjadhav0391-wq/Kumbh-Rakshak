import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export interface AuthUser {
  id: string;
  uid: string;
  email: string;
  name: string;
  phone?: string | null;
  emergencyContact?: string | null;
  age?: number | null;
  bloodGroup?: string | null;
  guardianContact?: string | null;
  qrId?: string | null;
  isVerified?: boolean | null;
  isBlocked?: boolean | null;
  role?: string | null;
  currentLocation?: string | null;
  savedRoutes?: string[] | null;
  language?: string | null;
}

interface AuthContextType {
  user: AuthUser | null;
  userProfile: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  refreshAuth: () => Promise<AuthUser | null>;
  setAuthenticatedUser: (user: any | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userProfile: null,
  loading: true,
  isAdmin: false,
  refreshAuth: async () => null,
  setAuthenticatedUser: () => {},
  logout: async () => {},
});

function normalizeUser(raw: any | null): AuthUser | null {
  if (!raw) return null;
  const id = raw.id || raw.uid;
  return {
    ...raw,
    id,
    uid: id,
  };
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const setAuthenticatedUser = useCallback((rawUser: any | null) => {
    setUser(normalizeUser(rawUser));
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await api.getMe();
      const normalized = normalizeUser(data?.user ?? null);
      setUser(normalized);
      return normalized;
    } catch (error) {
      console.error("Failed to fetch current user:", error);
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    refreshAuth().finally(() => setLoading(false));
  }, [refreshAuth]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      setUser(null);
      queryClient.clear();
      localStorage.removeItem("mockUser");
      localStorage.removeItem("adminSession");
    }
  }, []);

  const isAdmin = user?.role === "admin";

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile: user,
        loading,
        isAdmin,
        refreshAuth,
        setAuthenticatedUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
