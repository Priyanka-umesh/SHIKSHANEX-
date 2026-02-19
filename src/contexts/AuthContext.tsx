import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface SimpleUser {
  id: string;
  email: string;
  fullName: string;
  mobile: string | null;
}

interface AuthContextType {
  user: SimpleUser | null;
  loading: boolean;
  userRole: 'student' | 'admin' | 'employer' | null;
  profile: SimpleUser | null;
  emailVerified: boolean;
  signUp: (email: string, password: string, fullName: string, mobile?: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  verifyEmail: (token: string) => Promise<{ error: Error | null }>;
  resendVerificationEmail: (email: string, fullName: string) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Simple in-memory user database (in production, this would be a backend)
const users: Record<string, { password: string; fullName: string; mobile: string | null }> = {};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SimpleUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<'student' | 'admin' | 'employer' | null>(null);
  const [profile, setProfile] = useState<SimpleUser | null>(null);
  const [emailVerified, setEmailVerified] = useState(true);

  useEffect(() => {
    // Check if user is already logged in
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      setProfile(parsedUser);
      setUserRole('student'); // Default role
    }
    setLoading(false);
  }, []);

  const signUp = async (email: string, password: string, fullName: string, mobile?: string) => {
    try {
      // Check if user already exists
      if (users[email]) {
        return { error: new Error('Email already registered') };
      }

      // Create user
      users[email] = {
        password,
        fullName,
        mobile: mobile || null,
      };

      const newUser: SimpleUser = {
        id: Math.random().toString(36).substr(2, 9),
        email,
        fullName,
        mobile: mobile || null,
      };

      // Auto login
      localStorage.setItem('currentUser', JSON.stringify(newUser));
      setUser(newUser);
      setProfile(newUser);
      setUserRole('student');

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const userData = users[email];

      if (!userData || userData.password !== password) {
        return { error: new Error('Invalid email or password') };
      }

      const currentUser: SimpleUser = {
        id: Math.random().toString(36).substr(2, 9),
        email,
        fullName: userData.fullName,
        mobile: userData.mobile,
      };

      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      setUser(currentUser);
      setProfile(currentUser);
      setUserRole('student');

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    localStorage.removeItem('currentUser');
    setUser(null);
    setProfile(null);
    setUserRole(null);
    setEmailVerified(false);
  };

  const refreshProfile = async () => {
    // Profile is already up to date
  };

  const verifyEmail = async (token: string) => {
    return { error: null };
  };

  const resendVerificationEmail = async (email: string, fullName: string) => {
    return { error: null };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        userRole,
        profile,
        emailVerified,
        signUp,
        signIn,
        signOut,
        refreshProfile,
        verifyEmail,
        resendVerificationEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
