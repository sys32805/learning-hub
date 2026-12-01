# Case study: file storage and sharing (Dropbox / Google Drive style)

**Level:** SDE-2 / SDE-3
**Home:** [System Design](08-system-design/README.md)
**Uses:** [Databases and scaling](08-system-design/databases-and-scaling.md) | [Messaging and streaming](08-system-design/messaging-and-streaming.md) | [Reliability and security](08-system-design/reliability-and-security.md)

---

## 1. Requirements
**Functional**
- Upload, download, delete files (up to several GB).
- Folders, rename, move.
- Sync across a user's devices.
- Share with other users or by link with permissions (view, edit).
- Version history and restore.

**Non-functional**
- Durable: never lose a file (11 nines durability is the target of object stores).
- Highly available reads. Upload must be resumable on poor networks.
- Efficient bandwidth: don't re-upload unchanged data.
- Secure: encryption in transit and at rest, access control.
- Scale example: 100 million users, 10 GB average stored = about 1 exabyte of raw storage. Hot data is a small part.

## 2. Key ideas
1. **Separate metadata from content.** Metadata (names, folders, permissions, versions) is small and relational. File bytes are large and go to an **object store** (S3, GCS, or your own).
2. **Chunk files** (for example 4 MB blocks). Each chunk is identified by a hash of its content (SHA-256).
   - Resumable uploads: retry only failed chunks.
   - **Delta sync:** when a file changes, only changed chunks are uploaded.
   - **Deduplication:** identical chunks (the same file uploaded twice, or by many users) are stored once.
   - Parallel upload and download of chunks.
3. **Upload directly to the object store** with pre-signed URLs, so file bytes don't pass through your application servers.

## 3. Architecture
```text
Client (sync agent) -> API gateway -> Metadata service -> Metadata DB (sharded SQL)
        |                                   |
        |  pre-signed URLs                  +-> Notification service -> clients (long poll / WebSocket)
        v
   Object store (chunks)  <-- Block service (dedupe, encryption) <-- background workers (thumbnails, virus scan, indexing)
```

## 4. Upload flow
1. Client splits the file into chunks and computes hashes.
2. `POST /files/init` with the file name, size, and the list of chunk hashes.
3. Server replies with which chunks it **doesn't have yet** (dedupe) and pre-signed URLs for them.
4. Client uploads missing chunks in parallel, directly to the object store.
5. Client calls `POST /files/commit`. The server verifies all chunks exist, writes a new **file version** row listing the ordered chunk hashes, and updates the folder.
6. The server publishes a change event so other devices sync.
An abandoned upload leaves orphan chunks. A garbage collector removes chunks that no version references (use reference counts or periodic mark and sweep).

## 5. Metadata model (simplified)
```text
user(id, ...)
file(id, owner_id, parent_id, name, is_folder, current_version_id, deleted_at)
file_version(id, file_id, version_no, size, created_at, created_by_device)
version_chunk(version_id, chunk_index, chunk_hash)
chunk(hash PRIMARY KEY, size, storage_key, ref_count)
share(file_id, grantee_user_id | link_token, permission, expires_at)
```
Shard the metadata DB by `owner_id` (keeps a user's tree together). Listing a folder is `WHERE parent_id = ?`. Sharing across users means some cross-shard reads, acceptable.

## 6. Sync
- Each client keeps a local DB of the state it last saw and a **cursor** (change sequence number).
- It asks `GET /changes?since=cursor` and applies changes. For instant updates the server pushes a "something changed" signal over WebSocket or long polling, then the client pulls the changes.
- Local edits are detected by a file-system watcher, then chunked and uploaded.
- **Conflicts:** two devices edit offline. Use optimistic versioning: an upload based on an old version is rejected or saved as a "conflicted copy" the user resolves. Don't silently overwrite.

## 7. Download and caching
- Return pre-signed download URLs. Use a **CDN** for popular or shared files.
- Support range requests for large files and resume.
- Hot and cold storage tiers: move rarely accessed chunks to cheaper storage classes.

## 8. Security
- TLS in transit. Encryption at rest with per-file or per-chunk keys, managed with a KMS. Optional client-side encryption (the server can't dedupe across users then).
- Check permissions on every metadata call. Pre-signed URLs are short-lived and scoped to one object.
- Virus scanning asynchronously. Content-type checks. Rate limits.
- Audit logs for sharing and deletes. Soft delete (trash) with retention before purging.
- Dedupe across users can leak "this file exists" information. Mitigate by deduping only within an account or requiring proof of possession.

## 9. Durability and availability
- Object store replicates across zones, plus erasure coding to cut storage cost.
- Metadata DB: primary with synchronous replica in another zone, regular backups, point in time recovery.
- Version history gives protection from accidental deletes and ransomware.

## 10. Interview answers
**Q: Why not stream the file through the app servers?**
It ties up threads and bandwidth. Pre-signed URLs send bytes directly to storage and scale independently.

**Q: How do you make syncing efficient?**
Chunking with content hashes. Only changed chunks upload, and unchanged chunks are never re-sent.

**Q: How do you handle a huge file upload on a flaky network?**
Chunked resumable upload. The server tracks received chunks, and the client resumes with the remaining ones.

**Q: How do you delete data you no longer reference?**
Reference counts on chunks and a background garbage collector with a safety delay.
