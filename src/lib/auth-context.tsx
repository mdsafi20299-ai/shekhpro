import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";

export type AuthState = { user: User | null; ready: boolean };
export const AuthContext = createContext<AuthState>({ user: null, ready: false });
export const useAuth = () => useContext(AuthContext);

export function displayName(user: User | null): string {
  const m = (user?.user_metadata ?? {}) as Record<string, unknown>;
  return (typeof m["full_name"] === "string" && m["full_name"]) || (typeof m["name"] === "string" && m["name"]) || user?.email?.split("@")[0] || "Guest";
}
export function avatarUrl(user: User | null): string | null {
  const m = (user?.user_metadata ?? {}) as Record<string, unknown>;
  return (typeof m["avatar_url"] === "string" && m["avatar_url"]) || (typeof m["picture"] === "string" && m["picture"]) || null;
}
