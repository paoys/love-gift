import test from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { trackId } from "../lib/spotify";
const id = "4uLU6hMCjMI75M1A2tKUQC";
test("link parsing", () => {
  for (const s of [`spotify:track:${id}`, `https://open.spotify.com/track/${id}?si=x`]) assert.equal(trackId(s), id);
  assert.equal(trackId(`https://evil.com/track/${id}`), null);
});
test("rate limit and access rules", async () => {
  const db = new PGlite();
  await db.exec(`create role authenticated; create role service_role; create schema auth; create schema storage;
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    create table storage.buckets(id text,name text,public bool,file_size_limit int,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text);
    create function storage.foldername(n text) returns text[] language sql as $$ select string_to_array(n,'/') $$;
    grant usage on schema auth to authenticated;`);
  await db.exec(readFileSync("supabase/schema.sql", "utf8"));
  const ok = async () => (await db.query<{ c: boolean }>("select claim('k',2) c")).rows[0].c;
  assert.deepEqual([await ok(), await ok(), await ok(), await ok()], [true, true, true, false]);
  await db.exec(`grant select on gifts to authenticated;
    insert into gifts(owner,config) values('00000000-0000-0000-0000-000000000001','{}');
    set role authenticated; set test.uid='00000000-0000-0000-0000-000000000002';`);
  assert.equal((await db.query("select * from gifts")).rows.length, 0);
});
