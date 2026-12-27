# AMP private goal Web Push (staged, not deployed)

Reminder schedule: 08:00 Europe/London, 7, 3, 2, 1 and 0 calendar days before each incomplete checkpoint. The live app is not changed by this draft. When enabled, the browser derives date/count pairs from all active goals on successful saves, imports, restores, online and page-show events. No goal names, health notes, habit logs or other records are sent. An offline completion cannot cancel a previously synced alert until online again.

This requires an authenticated HTTPS worker with D1 and secrets. Use a free plan and a dedicated database. Do not deploy with placeholder settings or commit real secrets/phone subscriptions. Configure the private token and VAPID keys only in the hosting account. Restrict CORS to the current AMP publisher origin and push endpoints to Apple. Set the two UTC cron schedules; the worker checks UK local time and claims each morning once. An ambiguous send is not retried, to avoid duplicates.

Once deployed and verified, set the approved service origin in the client, release the service worker and client, and pair the user's Home Screen installation once. Enable notifications using the native prompt. Use Send test notification on the iPhone; a successful provider request is not proof that the phone displayed a notification. Verify with the user before calling the feature working.

Test locally: npm ci && npm test. This tests date arithmetic, data minimisation, integration hooks and the encrypted message construction, but does not send to Apple or exercise real Cloudflare infrastructure.
