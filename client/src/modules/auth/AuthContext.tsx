import React, { createContext, useContext } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { AuthUser } from "@/types/auth";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  const { data: user = null, isLoading } = useQuery<AuthUser | null>({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      try {
        const res = await api.get<{ user: AuthUser }>("/auth/me");
        return res.data.user;
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  async function login(email: string, password: string): Promise<AuthUser> {
    const res = await api.post<{ user: AuthUser }>("/auth/login", {
      email,
      password,
    });
    await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    queryClient.setQueryData(["auth", "me"], res.data.user);
    return res.data.user;
  }

  async function logout(): Promise<void> {
    await api.post("/auth/logout");
    queryClient.setQueryData(["auth", "me"], null);
    await queryClient.invalidateQueries();
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
