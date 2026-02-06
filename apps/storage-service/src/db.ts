import { Pool } from "pg";

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function initDb(retries = 10) {
  while (retries > 0) {
    try {
      // 1 Check DB connection
      await pool.query("SELECT 1");

      // 2 Create table if not exists
      await pool.query(`
        CREATE TABLE IF NOT EXISTS files (
          id UUID PRIMARY KEY,
          filename TEXT NOT NULL,
          content_type TEXT,
          s3_key TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'PENDING',
          created_at TIMESTAMP DEFAULT now()

        );
      `);

      console.log("✅ Database ready");
      return;
    } catch (err) {
      retries--;
      console.log(process.env.DATABASE_URL);
      console.log(`⏳ Waiting for database... (${retries} retries left)`);
      await sleep(2000);
    }
  }

  throw new Error("❌ Database not available after retries");
}
