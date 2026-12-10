import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../api/client.js";
import AuthContext from "./authContext.js";

const authKey = ["auth", "me"];

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data: user = null, isPending } = useQuery({
    queryKey: authKey,
    queryFn: async () => {
      try {
        const { data } = await api.get("/me");
        return data.user;
      } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 404) {
          return null;
        }
        throw error;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  useEffect(() => {
    const clearSession = () => queryClient.setQueryData(authKey, null);
    window.addEventListener("eventflow:auth-expired", clearSession);
    return () => window.removeEventListener("eventflow:auth-expired", clearSession);
  }, [queryClient]);

  const loginMutation = useMutation({
    mutationFn: async (credentials) => (await api.post("/login", credentials)).data.user,
    onSuccess: (nextUser) => queryClient.setQueryData(authKey, nextUser),
  });
  const registerMutation = useMutation({
    mutationFn: async (organization) => (await api.post("/register", organization)).data,
  });
  const logoutMutation = useMutation({
    mutationFn: async () => api.post("/logout"),
    onSettled: () => queryClient.setQueryData(authKey, null),
  });

  return (
    <AuthContext.Provider
      value={{
        user,
        isPending,
        login: loginMutation.mutateAsync,
        register: registerMutation.mutateAsync,
        logout: logoutMutation.mutateAsync,
        isLoggingIn: loginMutation.isPending,
        isRegistering: registerMutation.isPending,
        isLoggingOut: logoutMutation.isPending,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

