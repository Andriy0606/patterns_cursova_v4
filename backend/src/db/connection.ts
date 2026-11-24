import pg from "pg";

const connectionString = process.env.DATABASE_URL;
let pool: pg.Pool | undefined;

export function databaseConfigured(): boolean {
  return Boolean(connectionString);
}

export function getPool(): pg.Pool {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  pool ??= new pg.Pool({ connectionString });
  return pool;
}

export async function checkDatabase(): Promise<void> {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query("SELECT 1");
  } finally {
    await client.end();
  }
}
