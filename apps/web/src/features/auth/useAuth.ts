import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AuthResponse, Credentials } from "@lexibox/shared";
import { getMe, login, logout, signup } from "./auth.api";

export const ME_QUERY_KEY = ["auth", "me"] as const;

/** Current session/identity. Errors (401) mean "signed out"; no retry. */
export function useMe() {
  return useQuery({ queryKey: ME_QUERY_KEY, queryFn: getMe, retry: false });
}

/** Create an account; on success the user is signed in and `me` is primed. */
export function useSignup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credentials: Credentials) => signup(credentials),
    onSuccess: (data: AuthResponse) => {
      queryClient.setQueryData(ME_QUERY_KEY, data);
    },
  });
}

/** Log in; on success the user is signed in and `me` is primed. */
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credentials: Credentials) => login(credentials),
    onSuccess: (data: AuthResponse) => {
      queryClient.setQueryData(ME_QUERY_KEY, data);
    },
  });
}

/** Log out the current device; clears all cached data so no stale state lingers. */
export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => logout(),
    onSuccess: () => {
      queryClient.clear();
    },
  });
}
