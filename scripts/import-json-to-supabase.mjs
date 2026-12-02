/**
 * Import JSON Backup (from supabase/export_old_data.sql) into the NEW Supabase Database
 *
 * Usage:
 *   1. Run supabase/export_old_data.sql in your OLD database SQL Editor / psql and save output to backup.json
 *   2. Run:
 *      node scripts/import-json-to-supabase.mjs ./backup.json
 *      # or:
 *      npm run import:supabase -- ./backup.json
 */

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { createClient } from '@supabase/supabase-js';

const NEW_URL =
  process.env.NEW_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://yxfmxvpjvkirgeuwdnho.supabase.co';

const NEW_ANON_KEY =
  process.env.NEW_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_RF7Zh-Mtj5jkbdcdAcmMwA_zPBV0mfa';

const NEW_SERVICE_KEY = process.env.NEW_SUPABASE_SERVICE_ROLE_KEY || '';

const TABLES = [
  { name: 'company_profiles', conflict: 'user_id', omitId: true },
  { name: 'categories', conflict: 'id', omitId: false },
  { name: 'products', conflict: 'id', omitId: false },
  { name: 'customers', conflict: 'id', omitId: false },
  { name: 'invoices', conflict: 'id', omitId: false },
  { name: 'stock_alerts', conflict: 'id', omitId: false },
  { name: 'zatca_logs', conflict: 'id', omitId: false },
];

const BATCH_SIZE = 200;

async function upsertRows(client, tableCfg, rows) {
  if (!Array.isArray(rows) || rows.length === 0) return 0;
  let written = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE).map((r) => {
      if (!tableCfg.omitId) return r;
      const { id: _omitted, ...rest } = r;
      return rest;
    });

    const { error } = await client
      .from(tableCfg.name)
      .upsert(chunk, { onConflict: tableCfg.conflict });

    if (error) {
      throw new Error(`Failed upserting into "${tableCfg.name}": ${error.message}`);
    }
    written += chunk.length;
  }

  return written;
}

async function main() {
  const fileArg = process.argv[2] || 'backup.json';
  const filePath = path.resolve(process.cwd(), fileArg);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Backup JSON file not found: ${filePath}`);
  }

  const rawText = fs.readFileSync(filePath, 'utf8').trim();
  let parsed = JSON.parse(rawText);

  // Handle Supabase SQL Editor CSV/JSON wrapper format if wrapped in array/backup_json
  if (Array.isArray(parsed) && parsed[0]?.backup_json) {
    parsed =
      typeof parsed[0].backup_json === 'string'
        ? JSON.parse(parsed[0].backup_json)
        : parsed[0].backup_json;
  } else if (parsed?.backup_json) {
    parsed =
      typeof parsed.backup_json === 'string' ? JSON.parse(parsed.backup_json) : parsed.backup_json;
  }

  if (NEW_SERVICE_KEY) {
    console.log('[Admin Mode] Importing all users & tables using NEW_SUPABASE_SERVICE_ROLE_KEY...');
    const admin = createClient(NEW_URL, NEW_SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const users = Array.isArray(parsed.users) ? parsed.users : [];
    const userMap = new Map();

    const { data: existingList } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const existingByEmail = new Map(
      (existingList?.users || []).filter((u) => u.email).map((u) => [u.email.toLowerCase(), u])
    );

    for (const u of users) {
      const email = u.email?.toLowerCase();
      if (email && existingByEmail.has(email)) {
        userMap.set(u.id, existingByEmail.get(email).id);
        continue;
      }

      const tempPassword = `Mig!${Math.random().toString(36).slice(2)}A1#`;
      const { data: created, error } = await admin.auth.admin.createUser({
        id: u.id,
        email: u.email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: u.raw_user_meta_data || {},
      });

      if (!error && created?.user) {
        userMap.set(u.id, created.user.id);
      }
    }

    for (const tbl of TABLES) {
      const rows = (Array.isArray(parsed[tbl.name]) ? parsed[tbl.name] : [])
        .filter((r) => userMap.has(r.user_id))
        .map((r) => ({ ...r, user_id: userMap.get(r.user_id) }));
      const count = await upsertRows(admin, tbl, rows);
      console.log(`  - ${tbl.name}: ${count} rows imported`);
    }
    console.log('\nFull JSON import completed!');
    return;
  }

  // Single-account import mode using publishable key + new account email/password
  let email = process.env.NEW_USER_EMAIL || '';
  let password = process.env.NEW_USER_PASSWORD || '';

  if (!email || !password) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!email) email = await rl.question('New Supabase Account Email: ');
      if (!password) password = await rl.question('New Supabase Account Password: ');
    } finally {
      rl.close();
    }
  }

  const client = createClient(NEW_URL, NEW_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authErr } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (authErr || !authData?.user) {
    throw new Error(`Sign-in to new Supabase failed: ${authErr?.message || 'Invalid credentials'}`);
  }

  const newUserId = authData.user.id;
  for (const tbl of TABLES) {
    const rawRows = Array.isArray(parsed[tbl.name]) ? parsed[tbl.name] : [];
    const mapped = rawRows.map((r) => ({ ...r, user_id: newUserId }));
    const count = await upsertRows(client, tbl, mapped);
    console.log(`  - ${tbl.name}: ${count} rows imported`);
  }

  console.log('\nAccount JSON import completed!');
}

main().catch((err) => {
  console.error('\nImport failed:', err.message);
  process.exit(1);
});
