import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback,
} from "react";
import { authApi, tokenStore, AuthUser, AppRole } from "@/lib/api";

export type { AppRole };

interface AuthContextType {
  user: AuthUser | null;
  role: AppRole | null;
  profile: AuthUser | null; // alias for components reading profile.name
  loading: boolean;
  signUp: (
    email: string,
    password: string,
    name: string,
  ) => Promise<{ error: string | null }>;
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isAuthor: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(() => tokenStore.user);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Try refresh on mount if we have tokens but want fresh access
    (async () => {
      if (tokenStore.refresh && !tokenStore.access) await authApi.refresh();
      setUser(tokenStore.user);
      setLoading(false);
    })();

    const onLogout = () => setUser(null);
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, name: string) => {
      try {
        const res = await authApi.register({ email, password, name });
        tokenStore.set(res.data);
        setUser(res.data.user);
        return { error: null };
      } catch (e) {
        return { error: e instanceof Error ? e.message : "Failed to sign up" };
      }
    },
    [],
  );

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const res = await authApi.login({ email, password });
      tokenStore.set(res.data);
      setUser(res.data?.user);
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed to sign in" };
    }
  }, []);

  const signOut = useCallback(async () => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const role: AppRole | null = user?.role ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        profile: user,
        loading,
        signUp,
        signIn,
        signOut,
        isAdmin: role === "ADMIN",
        isAuthor: role === "ADMIN" || role === "AUTHOR",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
