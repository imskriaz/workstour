# Redis records storage

## 30 December 2026

The server accepts `PARK_DATABASE_URL=redis://[:password@]host:6379/database` and `rediss://...` for TLS. Redis stores the same named tables and append-only journals exposed by the existing records interface. Hashes hold current records, lists hold journals, and the backend keeps the same add, change, apply, search, fill, forget and close behavior used by memory and PostgreSQL.

`memory` remains the disposable audit mode. PostgreSQL remains the default production database choice in the existing deployment. Redis is selected only by its URL, so no browser-facing setting or secret is exposed. Connection failures name `PARK_DATABASE_URL`, and the Redis client reports its host without logging credentials.

This is software storage evidence. On the owner PC, a Windows service named `redis` remains registered, but its configured `D:/BtSoft/redis/redis-server.exe` path is stale because `D:/BtSoft` is absent. The service is stopped and disabled, with no listener on port 6379. No folder was removed because the requested target does not exist. The local service therefore has not been used for an end-to-end persistence test. A Redis server, TLS certificate, backup policy, failover and production capacity still need deployment verification before using Redis for a live park. Multi-process journal sequencing and change notification also remain deployment checks because the adapter does not yet coordinate writers through Redis pub/sub or a shared sequence.
