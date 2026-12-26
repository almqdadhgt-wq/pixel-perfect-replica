import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { NEXORA_API_URL } from "@/lib/nexora-api";
export type Account = { id: string; username: string; displayName: string };
export async function accountRequest<T>(
  path: string,
  token = "",
  method = "GET",
  payload?: unknown,
): Promise<T> {
  const response = await fetch(NEXORA_API_URL + path, {
    method,
    credentials: "omit",
    signal: AbortSignal.timeout(15000),
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(payload !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}),
  });
  const result = (await response.json()) as { ok: boolean; data: T; error?: { message?: string } };
  if (!response.ok || !result.ok)
    throw new Error(result.error?.message || `تعذر إكمال الطلب (${response.status})`);
  return result.data;
}
type Auth = {
  user: Account | null;
  token: string;
  ready: boolean;
  accept: (token: string, user: Account) => void;
  signOut: () => Promise<void>;
};
const Context = createContext<Auth | null>(null);
function storeToken(token: string) {
  try {
    if (token) sessionStorage.setItem("nexora_token", token);
    else sessionStorage.removeItem("nexora_token");
  } catch {
    /* The verified account still works in memory. */
  }
}
export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null),
    [token, setToken] = useState(""),
    [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    let saved = "";
    try {
      saved = sessionStorage.getItem("nexora_token") || "";
    } catch {
      // Session storage can be unavailable in privacy-restricted browsers.
    }
    if (!saved) {
      setReady(true);
      return;
    }
    accountRequest<Account>("/api/auth/me", saved)
      .then((account) => {
        if (active) {
          setUser(account);
          setToken(saved);
        }
      })
      .catch(() => {
        if (active) storeToken("");
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const accept = (value: string, account: Account) => {
    storeToken(value);
    setToken(value);
    setUser(account);
    setReady(true);
  };
  const signOut = async () => {
    try {
      if (token) await accountRequest("/api/auth/logout", token, "POST");
    } finally {
      storeToken("");
      setToken("");
      setUser(null);
    }
  };
  return (
    <Context.Provider value={{ user, token, ready, accept, signOut }}>{children}</Context.Provider>
  );
}
export function useAccount() {
  const value = useContext(Context);
  if (!value) throw new Error("AccountProvider required");
  return value;
}
