import { createBrowserClient } from '@supabase/ssr';
// Don't provide a type — let it infer everything
export const createClient = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
