import { Router } from "express";
import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3 } from "./s3";
import { pool } from "./db";
import { v4 as uuid } from "uuid";

const routes = Router();
const bucket = process.env.S3_BUCKET!;

routes.get("/healz", async (req, res) => {
 
  res.status(201).json({ message: "Listening"});
});
/**
 * Create presigned upload URL
 */

routes.post("/upload-url", async (req, res) => {
  const { filename, contentType } = req.body;

  if (!filename) {
    return res.status(400).json({ error: "filename is required" });
  }

  const id = uuid();
  const s3Key = uuid(); // opaque, non-guessable

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: s3Key,
    ContentType: contentType,
  });

  const url = await getSignedUrl(s3, command, { expiresIn: 300 });

  // Rewrite URL for external client
  const externalUrl = url.replace(
    process.env.S3_INTERNAL_ENDPOINT!,
    process.env.S3_EXTERNAL_ENDPOINT!,
  );

  await pool.query(
    `INSERT INTO files (id, filename, content_type, s3_key, status)
     VALUES ($1, $2, $3, $4, 'PENDING')`,
    [id, filename, contentType, s3Key],
  );

  res.status(201).json({ id, url: externalUrl });
});

/**
 * Confirm that file was uploaded (mark as UPLOADED)
 */
routes.post("/files/:id/complete", async (req, res) => {
  const { id } = req.params;

  const { rows } = await pool.query(
    `SELECT s3_key, status FROM files WHERE id = $1`,
    [id],
  );

  if (!rows.length) return res.status(404).json({ error: "File not found" });

  const file = rows[0];
  if (file.status !== "PENDING")
    return res.status(400).json({ error: "Invalid file state" });

  // Optional: verify object exists in S3
  try {
    await s3.send(new GetObjectCommand({ Bucket: bucket, Key: file.s3_key }));
  } catch {
    return res.status(400).json({ error: "File not uploaded to S3" });
  }

  await pool.query(`UPDATE files SET status='UPLOADED' WHERE id=$1`, [id]);

  res.status(204).send();
});

/**
 * Create presigned download URL
 * Only allow if status = UPLOADED
 */
routes.get("/download-url/:id", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT s3_key, status FROM files WHERE id = $1`,
    [req.params.id],
  );

  if (!rows.length) return res.status(404).json({ error: "File not found" });

  const file = rows[0];
  if (file.status !== "UPLOADED")
    return res.status(400).json({ error: "File not ready for download" });

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: file.s3_key,
  });

  const url = await getSignedUrl(s3, command, { expiresIn: 300 });

  const externalUrl = url.replace(
    process.env.S3_INTERNAL_ENDPOINT!,
    process.env.S3_EXTERNAL_ENDPOINT!,
  );

  res.json({ url: externalUrl });
});

/**
 * Get file metadata
 */
routes.get("/files/:id", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, filename, content_type, status, created_at
     FROM files
     WHERE id=$1`,
    [req.params.id],
  );

  if (!rows.length) return res.status(404).json({ error: "File not found" });

  res.json(rows[0]);
});

/**
 * List all files
 */
routes.get("/files", async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT id, filename, content_type, status, created_at
     FROM files
     ORDER BY created_at DESC`,
  );

  res.json(rows);
});

/**
 * Delete file (status-aware)
 */
routes.delete("/files/:id", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT s3_key, status FROM files WHERE id=$1`,
    [req.params.id],
  );

  if (!rows.length) return res.status(404).json({ error: "File not found" });

  const file = rows[0];

  // If uploaded, delete from S3
  if (file.status === "UPLOADED") {
    await s3.send(
      new DeleteObjectCommand({ Bucket: bucket, Key: file.s3_key }),
    );
  }

  // Mark as DELETED
  await pool.query(`UPDATE files SET status='DELETED' WHERE id=$1`, [
    req.params.id,
  ]);

  res.status(204).send();
});

export default routes;
