// Runs every migration on an in-memory Postgres (PGlite) with a minimal stand-in for
// Supabase's auth schema, then checks that RLS keeps each user's rows private.
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const migrationsDir = join(import.meta.dirname, '..', 'migrations')

const AUTH_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`

const GRANTS = `
  grant usage on schema public to anon, authenticated, service_role;
  grant all on all tables in schema public to anon, authenticated, service_role;
  grant all on all sequences in schema public to anon, authenticated, service_role;
`

const ALICE = '00000000-0000-0000-0000-00000000000a'
const BOB = '00000000-0000-0000-0000-00000000000b'

let db: PGlite

async function as<T>(user: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(user ? `set role authenticated; set request.jwt.claim.sub = '${user}';` : `set role anon; reset request.jwt.claim.sub;`)
  try {
    return await fn()
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub;')
  }
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(AUTH_STUB)
  for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(migrationsDir, file), 'utf8'))
  }
  await db.exec(GRANTS)
  await db.exec(`
    insert into auth.users (id, raw_user_meta_data) values
      ('${ALICE}', '{"full_name":"Alice"}'), ('${BOB}', '{"full_name":"Bob"}');
    insert into public.units (id, level, position, title_he, title_es, can_do_he)
      values ('a1-01', 'A1', 1, 'שלום', 'Hola', 'להציג את עצמי');
    insert into public.srs_cards (user_id, item_type, item_id, due)
      values ('${ALICE}', 'lexeme', 'hola', now()), ('${BOB}', 'lexeme', 'adios', now());
    insert into public.conversations (id, user_id) values ('11111111-1111-1111-1111-111111111111', '${ALICE}');
    insert into public.conversation_turns (conversation_id, role, text_es)
      values ('11111111-1111-1111-1111-111111111111', 'user', 'Hola');
    insert into public.ai_usage (user_id, kind, units) values ('${ALICE}', 'chat', 100);
  `)
}, 60_000)

afterAll(async () => {
  await db?.close()
})

describe('migrations and RLS', () => {
  it('creates a profile for each new user', async () => {
    const { rows } = await db.query<{ display_name: string; timezone: string }>(
      `select display_name, timezone from public.profiles where user_id = $1`,
      [ALICE],
    )
    expect(rows).toEqual([{ display_name: 'Alice', timezone: 'Asia/Jerusalem' }])
  })

  it('enables RLS on every public table', async () => {
    const { rows } = await db.query<{ relname: string }>(
      `select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
    )
    expect(rows).toEqual([])
  })

  it('lets anyone read content but not write it', async () => {
    const { rows } = await as(null, () => db.query(`select id from public.units`))
    expect(rows).toHaveLength(1)
    await expect(
      as(ALICE, () => db.query(`insert into public.units (id, level, position, title_he, title_es, can_do_he) values ('x','A1',9,'x','x','x')`)),
    ).rejects.toThrow(/row-level security/)
  })

  it('shows a user only their own learner rows', async () => {
    const alice = await as(ALICE, () => db.query<{ item_id: string }>(`select item_id from public.srs_cards`))
    const bob = await as(BOB, () => db.query<{ item_id: string }>(`select item_id from public.srs_cards`))
    expect(alice.rows.map((r) => r.item_id)).toEqual(['hola'])
    expect(bob.rows.map((r) => r.item_id)).toEqual(['adios'])
    const bobProfiles = await as(BOB, () => db.query(`select * from public.profiles`))
    expect(bobProfiles.rows).toHaveLength(1)
  })

  it('shows anonymous visitors no learner rows', async () => {
    const { rows } = await as(null, () => db.query(`select * from public.srs_cards`))
    expect(rows).toEqual([])
  })

  it('does not let a user write rows for someone else', async () => {
    await expect(
      as(BOB, () => db.query(`insert into public.srs_cards (user_id, item_type, item_id, due) values ($1, 'lexeme', 'x', now())`, [ALICE])),
    ).rejects.toThrow(/row-level security/)
    const updated = await as(BOB, () => db.query(`update public.srs_cards set reps = 99 where user_id = $1`, [ALICE]))
    expect(updated.affectedRows).toBe(0)
  })

  it('keeps conversation turns private to the conversation owner', async () => {
    const alice = await as(ALICE, () => db.query(`select * from public.conversation_turns`))
    const bob = await as(BOB, () => db.query(`select * from public.conversation_turns`))
    expect(alice.rows).toHaveLength(1)
    expect(bob.rows).toHaveLength(0)
  })

  it('does not let API roles call the signup trigger function', async () => {
    await expect(as(ALICE, () => db.query(`select public.handle_new_user()`))).rejects.toThrow(/permission denied/)
    await expect(as(null, () => db.query(`select public.handle_new_user()`))).rejects.toThrow(/permission denied/)
  })

  it('lets users read their AI usage but not write it', async () => {
    const { rows } = await as(ALICE, () => db.query(`select * from public.ai_usage`))
    expect(rows).toHaveLength(1)
    await expect(
      as(ALICE, () => db.query(`insert into public.ai_usage (user_id, kind, units) values ($1, 'chat', -1000)`, [ALICE])),
    ).rejects.toThrow(/row-level security/)
  })
})
