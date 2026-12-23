import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getPool } from "./connection.js";

const migrationsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "migrations");

async function migrate(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    create table if not exists schema_migrations (
      filename text primary key,
      applied_at timestamptz not null default now()
    )
  `);

  const applied = await pool.query<{ filename: string }>("select filename from schema_migrations");
  const done = new Set(applied.rows.map((row) => row.filename));
  const files = (await readdir(migrationsDir))
    .filter((name) => name.endsWith(".sql"))
    .sort();

  if (done.size === 0) {
    const existing = await pool.query<{ exists: boolean }>(
      "select to_regclass('public.users') is not null as exists",
    );
    if (existing.rows[0]?.exists) {
      for (const filename of files) {
        await pool.query("insert into schema_migrations (filename) values ($1)", [filename]);
      }
      console.log("Existing database marked as already migrated");
      return;
    }
  }

  for (const filename of files) {
    if (done.has(filename)) {
      continue;
    }
    const sql = await readFile(path.join(migrationsDir, filename), "utf8");
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query("insert into schema_migrations (filename) values ($1)", [filename]);
      await client.query("commit");
      console.log(`Applied ${filename}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }
}

try {
  await migrate();
} finally {
  await getPool().end();
}
