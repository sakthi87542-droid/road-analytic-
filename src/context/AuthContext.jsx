import React, { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_DEMO_USERS } from '../data/demoUsers';
import { sha256Hex } from '../utils/crypto';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';

const AuthContext = createContext(null);
const SESSION_KEY = 'tn_road_active_session_v1';
const USERS_KEY = 'tn_road_users_v1';

function mapProfile(p) {
  return {
    id: p.id,
    username: p.username,
    email: p.email,
    fullName: p.full_name,
    designation: p.designation,
    badgeNumber: p.badge_number,
    role: p.role,
    stateId: p.state_id,
    adminDistrictId: p.admin_district_id,
    policeStationId: p.police_station_id,
    isDemoAccount: p.is_demo_account,
    isActive: p.is_active,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const authMode = isSupabaseConfigured ? 'supabase' : 'demo';

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          if (data?.session?.user) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', data.session.user.id)
              .single();
            if (mounted && profile) setUser(mapProfile(profile));
          }
        } catch (err) {
          console.error('Supabase session restore failed:', err);
        } finally {
          if (mounted) setLoading(false);
        }
        return;
      }

      // Local demo session restore
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (raw && mounted) {
          setUser(JSON.parse(raw));
        }
      } catch {
        // ignore
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();
    return () => {
      mounted = false;
    };
  }, []);

  async function login(identifier, password) {
    const cleanIdentifier = (identifier || '').trim();
    if (!cleanIdentifier || !password) {
      throw new Error('Please enter both username/email and password.');
    }

    if (isSupabaseConfigured && supabase) {
      let emailToUse = cleanIdentifier;
      if (!cleanIdentifier.includes('@')) {
        const { data: resolvedEmail, error: rpcErr } = await supabase.rpc('resolve_login_email', {
          p_identifier: cleanIdentifier,
        });
        if (rpcErr || !resolvedEmail) {
          throw new Error('Account not found or inactive. Please check your username.');
        }
        emailToUse = resolvedEmail;
      }

      const { data: authData, error: signInErr } = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password,
      });
      if (signInErr) throw new Error(signInErr.message || 'Invalid credentials.');

      const { data: profile, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();
      if (profErr || !profile) {
        await supabase.auth.signOut();
        throw new Error('User authenticated, but profile assignment was not found in public.profiles.');
      }
      if (!profile.is_active) {
        await supabase.auth.signOut();
        throw new Error('This account has been deactivated by the State Administrator.');
      }
      const mapped = mapProfile(profile);
      setUser(mapped);
      return mapped;
    }

    // Local Demo Mode authentication using SHA-256 comparison (no plaintext passwords in JS)
    let users = INITIAL_DEMO_USERS;
    try {
      const saved = localStorage.getItem(USERS_KEY);
      if (saved) users = JSON.parse(saved);
    } catch {
      // fallback
    }

    const found = users.find(
      (u) =>
        u.username.toLowerCase() === cleanIdentifier.toLowerCase() ||
        u.email.toLowerCase() === cleanIdentifier.toLowerCase()
    );
    if (!found) {
      throw new Error('Invalid username or password.');
    }
    if (!found.isActive) {
      throw new Error('This account is deactivated. Contact State Administrator.');
    }

    const enteredHash = await sha256Hex(password);
    if (enteredHash !== found.passwordSha256) {
      throw new Error('Invalid username or password.');
    }

    const { passwordSha256: _omit, ...safeUser } = found;
    setUser(safeUser);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    } catch {
      // ignore
    }
    return safeUser;
  }

  async function logout() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, authMode, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
