import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Medja sign-in for the phone app. Codes are issued and checked by the Medja
 * server (EXPO_PUBLIC_API_URL); the session token it returns is kept here and
 * sent with every database request.
 */

const KEY = "medja.session";
const API = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export interface Session {
  token: string;
  user: { id: string; email: string };
}

let current: Session | null = null;

function expired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp !== "number" || payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

/** Loads the saved session (null if none or expired). */
export async function loadSession(): Promise<Session | null> {
  const raw = await AsyncStorage.getItem(KEY);
  const s = raw ? (JSON.parse(raw) as Session) : null;
  current = s && !expired(s.token) ? s : null;
  if (!current && raw) await AsyncStorage.removeItem(KEY);
  return current;
}

export async function saveSession(s: Session): Promise<void> {
  current = s;
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}

export async function clearSession(): Promise<void> {
  current = null;
  await AsyncStorage.removeItem(KEY);
}

/** Token for database calls; null when signed out. */
export async function sessionToken(): Promise<string | null> {
  return current?.token ?? null;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach Medja. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data as T;
}

/**
 * Emails a 6-digit sign-in code (sent by DexMail). Returns the challenge
 * ticket that must be sent back with the code; only this device has it.
 */
export async function requestCode(email: string): Promise<string> {
  const { challenge } = await post<{ challenge: string }>("/api/auth/request-code", { email });
  return challenge;
}

/** Checks the code for this challenge and returns the new session. */
export async function verifyCode(email: string, challenge: string, code: string): Promise<Session> {
  const { token, user } = await post<Session>("/api/auth/verify-code", { email, challenge, code });
  return { token, user };
}
