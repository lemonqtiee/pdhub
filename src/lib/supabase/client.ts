import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

let client: ReturnType<typeof createBrowserClient> | undefined;

/** The browser's Supabase client. Row-level security in the database decides what it may read. */
export function supabaseBrowser() {
  client ??= createBrowserClient(SUPABASE_URL!, SUPABASE_KEY!);
  return client;
}
