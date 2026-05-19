import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Profile, SeekerProfile, HelperProfile } from "./types";

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  seekerProfile: SeekerProfile | null;
  helperProfile: HelperProfile | null;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthCtx = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [seekerProfile, setSeekerProfile] = useState<SeekerProfile | null>(null);
  const [helperProfile, setHelperProfile] = useState<HelperProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfileData = useCallback(async (uid: string | undefined) => {
    if (!uid) {
      setProfile(null);
      setSeekerProfile(null);
      setHelperProfile(null);
      return;
    }
    const { data: prof } = await supabase
      .from("profiles")
      .select("*")
      .eq("auth_user_id", uid)
      .maybeSingle();
    setProfile(prof ?? null);

    if (prof?.user_type === "seeker") {
      const { data: sp } = await supabase
        .from("seeker_profiles")
        .select("*")
        .eq("profile_id", prof.id)
        .maybeSingle();
      setSeekerProfile(sp ?? null);
      setHelperProfile(null);
    } else if (prof?.user_type === "helper") {
      const { data: hp } = await supabase
        .from("helper_profiles")
        .select("*")
        .eq("profile_id", prof.id)
        .maybeSingle();
      setHelperProfile(hp ?? null);
      setSeekerProfile(null);
    } else {
      setSeekerProfile(null);
      setHelperProfile(null);
    }
  }, []);

  const refresh = useCallback(async () => {
    await loadProfileData(session?.user?.id);
  }, [session, loadProfileData]);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      // defer profile load to avoid blocking listener
      setTimeout(() => {
        loadProfileData(s?.user?.id).finally(() => setLoading(false));
      }, 0);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadProfileData(data.session?.user?.id).finally(() => setLoading(false));
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfileData]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setSeekerProfile(null);
    setHelperProfile(null);
  };

  return (
    <AuthCtx.Provider
      value={{
        user: session?.user ?? null,
        session,
        profile,
        seekerProfile,
        helperProfile,
        loading,
        refresh,
        signOut,
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function isProfileComplete(
  profile: Profile | null,
  sp: SeekerProfile | null,
  hp: HelperProfile | null,
) {
  if (!profile) return false;
  if (profile.user_type === "seeker") return !!sp?.profile_complete;
  if (profile.user_type === "helper") return !!hp?.profile_complete;
  return false;
}
