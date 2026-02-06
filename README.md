# File Service Microservice

A Node.js/TypeScript microservice for uploading, downloading, and managing files using **presigned URLs** with **S3 (LocalStack)** and storing metadata in **Postgres**. The service tracks file status (`PENDING`, `UPLOADED`, `DELETED`) to ensure a reliable file lifecycle.

---

## Features

* Presigned S3 upload URLs (`POST /upload-url`)
* Presigned S3 download URLs (`GET /download-url/:id`)
* File metadata and listing (`GET /files/:id`, `GET /files`)
* Delete files (`DELETE /files/:id`) with status-aware S3 deletion
* Upload confirmation endpoint (`POST /files/:id/complete`)
* Opaque S3 keys (IDs are not guessable)
* LocalStack-first design, compatible with AWS S3
* Dockerized for easy local development

---

## Architecture

```
Client → API → LocalStack S3
           ↓
         Postgres (metadata)
```

**File lifecycle:**

```
PENDING  →  UPLOADED  →  DELETED
```

* `PENDING`: upload URL generated, file not yet uploaded
* `UPLOADED`: file exists in S3, ready for download
* `DELETED`: file deleted from S3 or intentionally marked deleted

---

## Prerequisites

* Docker & Docker Compose
* Node.js 20+ (if running outside Docker)

---

## Quick Start (Docker)

1. Clone repository:

```bash
git clone <repo-url>
cd file-service
```

2. Start Docker services:

```bash
docker compose up --build
```

Services:

* API: [http://localhost:3000](http://localhost:3000)
* LocalStack S3: [http://localhost:4566](http://localhost:4566)
* Postgres: localhost:5432

3. Initialize LocalStack bucket:

```bash
chmod +x localstack/init/create-bucket.sh
./localstack/init/create-bucket.sh
```

4. Test endpoints via Postman, curl, or your frontend.

---

## Environment Variables

| Name                    | Description                | Example                                      |
| ----------------------- | -------------------------- | -------------------------------------------- |
| `AWS_REGION`            | AWS region (LocalStack)    | `us-east-1`                                  |
| `S3_BUCKET`             | Bucket name                | `files`                                      |
| `S3_INTERNAL_ENDPOINT`  | SDK endpoint inside Docker | `http://localstack:4566`                     |
| `S3_EXTERNAL_ENDPOINT`  | Endpoint for clients       | `http://localhost:4566`                      |
| `DATABASE_URL`          | Postgres connection string | `postgres://postgres:postgres@db:5432/files` |
| `AWS_ACCESS_KEY_ID`     | AWS key (LocalStack)       | `test`                                       |
| `AWS_SECRET_ACCESS_KEY` | AWS secret (LocalStack)    | `test`                                       |

---

## API Endpoints

### Upload

**Request upload URL**

```
POST /upload-url
Body: {
  "filename": "example.txt",
  "contentType": "text/plain"
}
Response: { "id": "<uuid>", "url": "<presigned-url>" }
```

**Complete upload**

```
POST /files/:id/complete
Marks a PENDING file as UPLOADED
```

---

### Download

```
GET /download-url/:id
Returns presigned URL (only if UPLOADED)
```

---

### Metadata

```
GET /files/:id
GET /files
Returns file metadata including status
```

---

### Delete

```
DELETE /files/:id
Deletes file from S3 if UPLOADED and marks status as DELETED
```

---

## Database Schema

```sql
CREATE TABLE files (
  id UUID PRIMARY KEY,
  filename TEXT NOT NULL,
  content_type TEXT,
  s3_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP DEFAULT now()
);
```

---

## Notes

* **Presigned URLs** are short-lived (5 minutes by default)
* **S3 keys are opaque** and never exposed to clients directly
* **Upload confirmation** is required to mark files as UPLOADED
* Works entirely with LocalStack, no AWS account required

---


