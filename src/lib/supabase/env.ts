// NEXT_PUBLIC_ values must be written out literally so Next.js can inline them into the browser bundle.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** When Supabase is not set up the app runs in prototype mode with sample data and a role switcher. */
export const authConfigured = () => !!(SUPABASE_URL && SUPABASE_KEY);
