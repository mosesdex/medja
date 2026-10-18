import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { clearSession, loadSession, saveSession, type Session } from "./session";

export type Role = "owner" | "supervisor" | "accountant" | "cleaner";
export interface Member {
  userId: string;
  companyId: string;
  role: Role;
  name: string;
}

interface AuthState {
  loading: boolean;
  session: Session | null;
  member: Member | null;
  signIn: (s: Session) => Promise<void>;
  refreshMember: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState>({
  loading: true,
  session: null,
  member: null,
  signIn: async () => {},
  refreshMember: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [member, setMember] = useState<Member | null>(null);

  async function loadMember(s: Session | null) {
    if (!s) {
      setMember(null);
      return;
    }
    const { data } = await supabase
      .from("members")
      .select("user_id, company_id, role, name")
      .eq("user_id", s.user.id)
      .maybeSingle();
    if (data) {
      const r = data as { user_id: string; company_id: string; role: string; name: string };
      setMember({ userId: r.user_id, companyId: r.company_id, role: r.role as Role, name: r.name });
    } else {
      setMember(null);
    }
  }

  useEffect(() => {
    loadSession().then(async (s) => {
      setSession(s);
      await loadMember(s);
      setLoading(false);
    });
  }, []);

  return (
    <Ctx.Provider
      value={{
        loading,
        session,
        member,
        signIn: async (s) => {
          await saveSession(s);
          await loadMember(s);
          setSession(s);
        },
        refreshMember: () => loadMember(session),
        signOut: async () => {
          await clearSession();
          setMember(null);
          setSession(null);
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
