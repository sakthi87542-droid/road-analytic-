import React, { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_DEMO_USERS } from '../data/demoDataset';
import { sha256Hex } from '../utils/crypto';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';

const AuthContext = createContext(null);
// Note: We NEVER store passwords in localStorage or sessionStorage — only non-sensitive active profile metadata.
const SESSION_PROFILE_KEY = 'tn_police_active_profile_v2';
const USERS_KEY = 'tn_road_safety_v2_users';

export function getDefaultPoliceRoute(user) {
  return user?.role === 'station_officer' ? '/police/accidents/new' : '/police/approvals';
}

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
    policeZoneId: p.police_zone_id,
    policeStationId: p.police_station_id,
    permissions: {
      canCreate: p.role === 'station_officer' || (p.role === 'district_admin' && p.admin_district_id === 'dist-chennai'),
      canEdit: p.role === 'station_officer' || (p.role === 'district_admin' && p.admin_district_id === 'dist-chennai'),
      canApprove: p.role === 'district_admin' || p.role === 'state_admin',
      canPublish: p.role === 'district_admin' || p.role === 'state_admin',
    },
    isDemoAccount: p.is_demo_account,
    isActive: p.is_active,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState(isSupabaseConfigured ? 'supabase' : 'demo-preview');
  const [loading, setLoading] = useState(true);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  useEffect(() => {
    let mounted = true;
    let subscription = null;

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
            if (mounted && profile && profile.is_active) {
              setUser(mapProfile(profile));
              setAuthMode('supabase');
            }
          } else {
            // Check if local demo preview session is active
            const raw = sessionStorage.getItem(SESSION_PROFILE_KEY);
            if (raw && mounted) {
              setUser(JSON.parse(raw));
              setAuthMode('demo-preview');
            }
          }
        } catch (err) {
          console.warn('Auth restore notice:', err.message);
        }

        const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_OUT' && mounted) {
            setUser(null);
            sessionStorage.removeItem(SESSION_PROFILE_KEY);
          } else if (event === 'TOKEN_REFRESHED') {
            setSessionExpiredNotice(false);
          }
        });
        subscription = authListener?.subscription;
      } else {
        try {
          const raw = sessionStorage.getItem(SESSION_PROFILE_KEY);
          if (raw && mounted) {
            setUser(JSON.parse(raw));
            setAuthMode('demo-preview');
          }
        } catch {
          // ignore
        }
      }

      if (mounted) setLoading(false);
    }

    init();
    return () => {
      mounted = false;
      subscription?.unsubscribe?.();
    };
  }, []);

  async function login(identifier, password, remember = false) {
    const cleanId = (identifier || '').trim();
    if (!cleanId || !password) {
      throw new Error('Please enter both username/email and password.');
    }

    // 1. Try Live Supabase Auth when configured
    if (isSupabaseConfigured && supabase) {
      const emailToTry = cleanId.includes('@') ? cleanId : `${cleanId.toLowerCase()}@tnpolice.demo`;
      const { data: authData, error: signInErr } = await supabase.auth.signInWithPassword({
        email: emailToTry,
        password,
      });

      if (!signInErr && authData?.user) {
        const { data: profile, error: profErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authData.user.id)
          .single();

        if (profErr || !profile) {
          await supabase.auth.signOut();
          throw new Error('Authenticated user has no assigned profile in public.profiles.');
        }
        if (!profile.is_active) {
          await supabase.auth.signOut();
          throw new Error('Account is inactive. Contact the State Administrator.');
        }

        const mapped = mapProfile(profile);
        setUser(mapped);
        setAuthMode('supabase');
        setSessionExpiredNotice(false);
        return mapped;
      }

      // If Supabase returned Invalid login credentials because the demo user hasn't been seeded into auth.users yet,
      // allow explicit fallback ONLY for local demo verification on localhost without pretending it's Supabase Auth.
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

      if (!isLocalhost) {
        throw new Error(signInErr?.message || 'Invalid officer credentials.');
      }
    }

    // 2. Local Demonstration Preview Fallback (localhost / offline mode; SHA-256 verified, NO plaintext in JS)
    let users = INITIAL_DEMO_USERS;
    try {
      const saved = localStorage.getItem(USERS_KEY);
      if (saved) users = JSON.parse(saved);
    } catch {
      // ignore
    }

    const found = users.find(
      (u) =>
        u.username.toLowerCase() === cleanId.toLowerCase() ||
        u.email.toLowerCase() === cleanId.toLowerCase()
    );
    if (!found) {
      throw new Error('Officer account not found or invalid credentials.');
    }
    if (!found.isActive) {
      throw new Error('This account has been deactivated by the State Administrator.');
    }

    const digest = await sha256Hex(password);
    if (digest !== found.passwordSha256) {
      throw new Error('Invalid officer username or password.');
    }

    const { passwordSha256: _omit, ...safeProfile } = found;
    setUser(safeProfile);
    setAuthMode('demo-preview');
    setSessionExpiredNotice(false);
    try {
      sessionStorage.setItem(SESSION_PROFILE_KEY, JSON.stringify(safeProfile));
      if (remember) {
        localStorage.setItem('tn_police_remember_username', safeProfile.username);
      }
    } catch {
      // ignore
    }
    return safeProfile;
  }

  async function requestPasswordReset(email) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Password reset emails require a live Supabase Auth connection.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) throw error;
  }

  async function logout() {
    if (isSupabaseConfigured && supabase && authMode === 'supabase') {
      await supabase.auth.signOut();
    }
    setUser(null);
    try {
      sessionStorage.removeItem(SESSION_PROFILE_KEY);
    } catch {
      // ignore
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        authMode,
        loading,
        sessionExpiredNotice,
        login,
        logout,
        requestPasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
