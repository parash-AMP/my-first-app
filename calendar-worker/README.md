# AMP calendar feed

The existing GitHub Pages site remains the AMP app. This Worker serves a separate calendar feed. Use one browser as the source of the calendar because each publish replaces the previous list.

1. Create a Cloudflare Workers KV namespace for this feed. Copy `wrangler.example.toml` to `wrangler.toml` outside the public AMP checkout and set its namespace ID. Keep the local config with a copy of `worker.mjs`.
2. With Wrangler authenticated to the hosting account, configure separate `READ_TOKEN` and `WRITE_TOKEN` secrets using `wrangler secret put`. Use independent 32-byte random values encoded as 64 lowercase hexadecimal characters. Deploy the Worker.
3. Verify the hosted Worker rejects an absent or incorrect write key and serves a synthetic event at the subscription URL before connecting actual AMP data.
4. In AMP, open **Backup & privacy → Apple Calendar sync**. Enter the subscription URL in the form `https://<worker>.workers.dev/feed/<read-token>.ics` and the separate write key. Select the record types to share and connect.
5. Choose **Subscribe in Apple Calendar**. Leave this browser as the active source. AMP retries when it comes back online. Apple controls the refresh schedule.

Timed tasks use local wall-clock times, with a 30-minute calendar slot when the planner task has no duration. Goal and checkpoint dates, Life Admin due dates, and daily habit totals use all-day entries. Keep the read URL private. Disconnect in AMP to clear the hosted events. Rotate the read token to revoke a subscription URL.
