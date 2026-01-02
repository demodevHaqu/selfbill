import { createBrowserClient } from "@supabase/ssr";

// Note: Using untyped client due to database type mismatches
// TODO: Regenerate types from Supabase: npx supabase gen types typescript --project-id <project-id>
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
