import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import { sessionToken } from "./session";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

/** Database/storage client, authorised with the Medja session token (see session.ts). */
export const supabase = createClient(url, anon, { accessToken: sessionToken });
