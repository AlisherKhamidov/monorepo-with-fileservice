

### `postman/README.md`

# Postman Collection for File Service Microservice

This folder contains a **Postman collection** for testing the File Service API locally or in other environments.

---

## Folder Structure

```
postman/
├─ FileService.postman_collection.json     # Postman collection with all endpoints
└─ README.md                               # This guide
```

---

## Importing the Collection

1. Open Postman.
2. Click **Import → File**.
3. Select `FileService.postman_collection.json` from this folder.
4. If available, also import `FileService.postman_environment.json`.

---

## Configuring Environment

The environment file defines variables used in the requests:

| Variable             | Description                                | Example                  |
| -------------------- | ------------------------------------------ | ------------------------ |
| `baseUrl`            | Base URL of your API                       | `http://localhost:3000`  |
| `s3InternalEndpoint` | LocalStack internal S3 endpoint (optional) | `http://localstack:4566` |
| `s3ExternalEndpoint` | Endpoint used in presigned URLs            | `http://localhost:4566`  |

> Adjust `baseUrl` if your API runs on a different host or port.

---

## Available Endpoints

The collection includes all routes:

| Method | Endpoint              | Description                                      |
| ------ | --------------------- | ------------------------------------------------ |
| POST   | `/upload-url`         | Request a presigned upload URL                   |
| POST   | `/files/:id/complete` | Confirm file upload (mark as UPLOADED)           |
| GET    | `/download-url/:id`   | Get presigned download URL (only UPLOADED files) |
| GET    | `/files/:id`          | Get file metadata                                |
| GET    | `/files`              | List all files                                   |
| DELETE | `/files/:id`          | Delete file (status-aware)                       |

---

