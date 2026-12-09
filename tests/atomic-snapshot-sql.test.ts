import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("atomic snapshot migration", () => {
  it("rolls back invalid writes, rejects stale versions and enforces ownership", async () => {
    const db = new PGlite();
    try {
      await db.exec(`
        create role anon; create role authenticated;
        create schema auth;
        create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
        create table public.documents (id uuid primary key, owner_id uuid not null, updated_at timestamptz default now());
        create table public.annotations (id uuid primary key, document_id uuid not null references public.documents(id), page_number integer not null check(page_number>0), schema_version integer not null, annotation jsonb not null, updated_at timestamptz default now());
        grant usage on schema public, auth to authenticated;
        grant select, insert, update, delete on public.annotations to authenticated;
        grant select on public.documents to authenticated;
        insert into public.documents (id, owner_id) values ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
        insert into public.annotations values ('22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111',1,1,'{"old":true}',now());
      `);
      await db.exec(readFileSync("supabase/migrations/20260912000003_atomic_annotation_snapshots.sql", "utf8"));
      await db.exec("set test.uid = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'; set role authenticated;");
      const documentId = "11111111-1111-4111-8111-111111111111";
      const row = { id: "33333333-3333-4333-8333-333333333333", page_number: 1, annotation: { value: "new" } };
      const save = (revision: number, entries: unknown[]) => db.query<{ revision: number }>("select public.save_annotation_snapshot($1, $2, $3) as revision", [documentId, revision, JSON.stringify(entries)]);
      await expect(save(0, [row, row])).rejects.toThrow(/duplicate key/);
      const old = await db.query<{ annotation: { old: boolean } }>("select annotation from public.annotations where document_id=$1", [documentId]);
      expect(old.rows[0].annotation.old).toBe(true);
      const result = await save(0, [row]);
      expect(Number(result.rows[0].revision)).toBe(1);
      await expect(save(0, [row])).rejects.toThrow(/CLASSBOARD_CONFLICT/);
      await expect(db.exec("delete from public.annotations")).rejects.toThrow(/permission denied/);
      await db.exec("set test.uid = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';");
      await expect(save(1, [row])).rejects.toThrow(/Document not found/);
    } finally { await db.close(); }
  }, 30000);
});
