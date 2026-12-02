-- ==============================================================================
-- Export ALL Data from OLD Supabase PostgreSQL Database as JSON
-- Run this in your OLD Supabase SQL Editor (or DBeaver / pgAdmin / psql)
-- Copy the resulting JSON output and import it via Settings or scripts/import-json-to-supabase.mjs
-- ==============================================================================

SELECT json_build_object(
  'exported_at', NOW(),
  'source_project', 'hhpzsmytxicwseosvotu',
  'users', COALESCE((
    SELECT json_agg(json_build_object(
      'id', id,
      'email', email,
      'raw_user_meta_data', raw_user_meta_data
    ))
    FROM auth.users
  ), '[]'::json),
  'company_profiles', COALESCE((SELECT json_agg(t) FROM public.company_profiles t), '[]'::json),
  'categories',       COALESCE((SELECT json_agg(t) FROM public.categories t), '[]'::json),
  'products',         COALESCE((SELECT json_agg(t) FROM public.products t), '[]'::json),
  'customers',        COALESCE((SELECT json_agg(t) FROM public.customers t), '[]'::json),
  'invoices',         COALESCE((SELECT json_agg(t) FROM public.invoices t), '[]'::json),
  'stock_alerts',     COALESCE((SELECT json_agg(t) FROM public.stock_alerts t), '[]'::json),
  'zatca_logs',       COALESCE((SELECT json_agg(t) FROM public.zatca_logs t), '[]'::json)
) AS backup_json;
