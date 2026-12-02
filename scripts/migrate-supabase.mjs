/**
 * Supabase Database Migration Script
 * Transfers all data from the old Supabase project to the new Supabase project.
 *
 * Supports two modes:
 * 1) Full Admin Migration (ALL users + ALL 7 tables):
 *    Set OLD_SUPABASE_SERVICE_ROLE_KEY and NEW_SUPABASE_SERVICE_ROLE_KEY in .env or shell.
 *
 * 2) Single-Account Migration (using publishable keys + user email/password):
 *    Set OLD_USER_EMAIL and OLD_USER_PASSWORD (and optionally NEW_USER_EMAIL / NEW_USER_PASSWORD).
 *
 * Usage:
 *   node scripts/migrate-supabase.mjs
 *   # or:
 *   npm run migrate:supabase
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const OLD_URL = process.env.OLD_SUPABASE_URL || 'https://hhpzsmytxicwseosvotu.supabase.co';
const OLD_ANON_KEY =
  process.env.OLD_SUPABASE_ANON_KEY || 'sb_publishable_4lhX_MdVT7vIUShCwyRntw_scaqqSQc';
const OLD_SERVICE_KEY = process.env.OLD_SUPABASE_SERVICE_ROLE_KEY || '';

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
const PAGE_SIZE = 1000;

async function fetchAllRows(client, tableName, userIdFilter = null) {
  const rows = [];
  let from = 0;

  while (true) {
    let query = client
      .from(tableName)
      .select('*')
      .range(from, from + PAGE_SIZE - 1);

    if (userIdFilter) {
      query = query.eq('user_id', userIdFilter);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed reading "${tableName}": ${error.message}`);
    }
    if (!data || data.length === 0) break;

    rows.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return rows;
}

async function upsertInBatches(client, tableConfig, rows) {
  if (rows.length === 0) return 0;

  let totalInserted = 0;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE).map((row) => {
      if (!tableConfig.omitId) return row;
      const { id: _omitted, ...rest } = row;
      return rest;
    });

    const { error } = await client
      .from(tableConfig.name)
      .upsert(batch, { onConflict: tableConfig.conflict });

    if (error) {
      throw new Error(
        `Failed writing batch ${Math.floor(i / BATCH_SIZE) + 1} to "${tableConfig.name}": ${error.message}`
      );
    }
    totalInserted += batch.length;
  }

  return totalInserted;
}

async function listAllAuthUsers(adminClient) {
  const allUsers = [];
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw new Error(`Failed listing auth users: ${error.message}`);
    }
    const users = data?.users || [];
    allUsers.push(...users);
    if (users.length < perPage) break;
    page += 1;
  }

  return allUsers;
}

async function migrateFullAdmin() {
  console.log('\n[Mode 1] Full Admin Migration (all users & all tables)...');
  const oldAdmin = createClient(OLD_URL, OLD_SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const newAdmin = createClient(NEW_URL, NEW_SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Migrate Auth users and build oldUserId -> newUserId map
  const oldUsers = await listAllAuthUsers(oldAdmin);
  const existingNewUsers = await listAllAuthUsers(newAdmin);

  const newByEmail = new Map();
  const newById = new Map();
  for (const u of existingNewUsers) {
    if (u.email) newByEmail.set(u.email.toLowerCase(), u);
    newById.set(u.id, u);
  }

  const userIdMap = new Map();
  let createdUsers = 0;
  let matchedUsers = 0;

  for (const oldUser of oldUsers) {
    const email = oldUser.email?.toLowerCase();
    if (newById.has(oldUser.id)) {
      userIdMap.set(oldUser.id, oldUser.id);
      matchedUsers += 1;
      continue;
    }
    if (email && newByEmail.has(email)) {
      userIdMap.set(oldUser.id, newByEmail.get(email).id);
      matchedUsers += 1;
      continue;
    }

    // Create user preserving original UUID
    const tempPassword = `Mig!${Math.random().toString(36).slice(2)}A1#`;
    const { data: created, error: createErr } = await newAdmin.auth.admin.createUser({
      id: oldUser.id,
      email: oldUser.email,
      phone: oldUser.phone || undefined,
      password: tempPassword,
      email_confirm: Boolean(oldUser.email_confirmed_at || true),
      phone_confirm: Boolean(oldUser.phone_confirmed_at),
      user_metadata: oldUser.user_metadata || {},
      app_metadata: oldUser.app_metadata || {},
    });

    if (createErr) {
      console.warn(`  ! Could not migrate user ${oldUser.email || oldUser.id}: ${createErr.message}`);
      continue;
    }

    userIdMap.set(oldUser.id, created.user.id);
    createdUsers += 1;
  }

  console.log(
    `Auth users synced: ${createdUsers} created, ${matchedUsers} already existed (total mapped: ${userIdMap.size}/${oldUsers.length}).`
  );
  if (createdUsers > 0) {
    console.log(
      'Note: Newly created auth users were assigned temporary random passwords; users should use "Forgot Password" or reset passwords in Supabase Auth.'
    );
  }

  // 2. Migrate all 7 tables
  const summary = {};
  for (const table of TABLES) {
    const sourceRows = await fetchAllRows(oldAdmin, table.name);
    const mappedRows = sourceRows
      .filter((r) => userIdMap.has(r.user_id))
      .map((r) => ({
        ...r,
        user_id: userIdMap.get(r.user_id),
      }));

    const skipped = sourceRows.length - mappedRows.length;
    const written = await upsertInBatches(newAdmin, table, mappedRows);
    summary[table.name] = { read: sourceRows.length, written, skipped };
    console.log(`  - ${table.name}: ${written}/${sourceRows.length} rows transferred${skipped ? ` (${skipped} skipped - missing user)` : ''}`);
  }

  return summary;
}

async function migrateSingleUserWithPublishableKeys(oldEmail, oldPassword, newEmail, newPassword) {
  console.log(`\n[Mode 2] Single-Account Migration for ${oldEmail}...`);
  const oldClient = createClient(OLD_URL, OLD_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const newClient = createClient(NEW_URL, NEW_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Authenticate against old DB
  const { data: oldAuth, error: oldErr } = await oldClient.auth.signInWithPassword({
    email: oldEmail.trim(),
    password: oldPassword,
  });
  if (oldErr || !oldAuth?.user) {
    throw new Error(`Old database login failed: ${oldErr?.message || 'Invalid credentials'}`);
  }
  const oldUserId = oldAuth.user.id;
  console.log(`  Signed into OLD database (user_id: ${oldUserId})`);

  // 2. Authenticate or sign up on new DB
  let newUserId = '';
  const targetEmail = (newEmail || oldEmail).trim();
  const targetPassword = newPassword || oldPassword;

  const { data: newSignIn, error: newSignInErr } = await newClient.auth.signInWithPassword({
    email: targetEmail,
    password: targetPassword,
  });

  if (newSignIn?.user) {
    newUserId = newSignIn.user.id;
    console.log(`  Signed into NEW database (user_id: ${newUserId})`);
  } else {
    const { data: newSignUp, error: newSignUpErr } = await newClient.auth.signUp({
      email: targetEmail,
      password: targetPassword,
      options: {
        data: oldAuth.user.user_metadata || {},
      },
    });
    if (newSignUpErr || !newSignUp?.user) {
      throw new Error(
        `New database login/signup failed: ${newSignUpErr?.message || newSignInErr?.message || 'Unknown error'}`
      );
    }
    if (!newSignUp.session) {
      throw new Error(
        'New user was created but requires email confirmation. Disable "Confirm email" in your new Supabase Auth settings or confirm the email, then re-run this script.'
      );
    }
    newUserId = newSignUp.user.id;
    console.log(`  Created and signed into NEW database account (user_id: ${newUserId})`);
  }

  // 3. Transfer all 7 tables
  const summary = {};
  for (const table of TABLES) {
    const sourceRows = await fetchAllRows(oldClient, table.name, oldUserId);
    const mappedRows = sourceRows.map((row) => ({
      ...row,
      user_id: newUserId,
    }));

    const written = await upsertInBatches(newClient, table, mappedRows);
    summary[table.name] = { read: sourceRows.length, written };
    console.log(`  - ${table.name}: ${written} rows transferred`);
  }

  return summary;
}

async function main() {
  console.log('==============================================================');
  console.log(' Supabase Data Migration Tool (Old DB -> New DB)');
  console.log(` Old DB: ${OLD_URL}`);
  console.log(` New DB: ${NEW_URL}`);
  console.log('==============================================================');

  if (OLD_SERVICE_KEY && NEW_SERVICE_KEY) {
    await migrateFullAdmin();
    console.log('\nMigration completed successfully!');
    return;
  }

  let oldEmail = process.env.OLD_USER_EMAIL || '';
  let oldPassword = process.env.OLD_USER_PASSWORD || '';
  const newEmail = process.env.NEW_USER_EMAIL || '';
  const newPassword = process.env.NEW_USER_PASSWORD || '';

  if (!oldEmail || !oldPassword) {
    console.log(
      '\nTip: For full multi-user migration, set OLD_SUPABASE_SERVICE_ROLE_KEY and NEW_SUPABASE_SERVICE_ROLE_KEY.'
    );
    console.log('Otherwise, enter your account email & password to migrate your tenant data:\n');

    const rl = readline.createInterface({ input, output });
    try {
      if (!oldEmail) oldEmail = await rl.question('Account Email: ');
      if (!oldPassword) oldPassword = await rl.question('Account Password: ');
    } finally {
      rl.close();
    }
  }

  if (!oldEmail || !oldPassword) {
    throw new Error('Email and password are required when service_role keys are not provided.');
  }

  await migrateSingleUserWithPublishableKeys(oldEmail, oldPassword, newEmail, newPassword);
  console.log('\nAccount migration completed successfully!');
}

main().catch((err) => {
  console.error('\nMigration failed:', err.message);
  process.exit(1);
});
