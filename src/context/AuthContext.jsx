import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session on mount
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const user = session.user;
        // Fetch profile to check role
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role, full_name')
          .eq('id', user.id)
          .single();

        if (error || !profile || profile.role !== 'admin') {
          // No admin role – sign out
          await supabase.auth.signOut();
          setAdmin(null);
        } else {
          setAdmin({
            id: user.id,
            name: profile.full_name || user.email,
            email: user.email,
            role: profile.role,
            session: session,
          });
        }
      }
      setLoading(false);
    };

    checkSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT') {
          setAdmin(null);
          setLoading(false);
        } else if (event === 'SIGNED_IN' && session) {
          const user = session.user;
          const { data: profile } = await supabase
            .from('profiles')
            .select('role, full_name')
            .eq('id', user.id)
            .single();
          if (profile?.role === 'admin') {
            setAdmin({
              id: user.id,
              name: profile.full_name || user.email,
              email: user.email,
              role: profile.role,
              session: session,
            });
          } else {
            // Not admin – sign out
            await supabase.auth.signOut();
            setAdmin(null);
          }
        }
        setLoading(false);
      }
    );

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;

    const user = data.user;
    // Fetch profile to confirm admin role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', user.id)
      .single();

    if (profileError || !profile || profile.role !== 'admin') {
      // Sign out immediately if not admin
      await supabase.auth.signOut();
      throw new Error('This account does not have admin privileges.');
    }

    const adminData = {
      id: user.id,
      name: profile.full_name || user.email,
      email: user.email,
      role: profile.role,
      session: data.session,
    };
    setAdmin(adminData);
    return adminData;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}