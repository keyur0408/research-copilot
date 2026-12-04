import "dotenv/config";
import { pool } from "./db.js";

await pool.query("CREATE EXTENSION IF NOT EXISTS vector");

await pool.query(`
  CREATE TABLE IF NOT EXISTS documents (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`);

await pool.query(`
  CREATE TABLE IF NOT EXISTS chunks (
    id SERIAL PRIMARY KEY,
    document_id INT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    page INT,
    content TEXT NOT NULL,
    embedding vector(1536) NOT NULL
  )
`);

await pool.query(`
  CREATE INDEX IF NOT EXISTS chunks_embedding_idx
  ON chunks USING hnsw (embedding vector_cosine_ops)
`);

const { rows } = await pool.query(
  "SELECT extversion FROM pg_extension WHERE extname = 'vector'"
);
console.log("Database ready. pgvector version:", rows[0]?.extversion);

await pool.end();