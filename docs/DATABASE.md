# MarketPulse database design — checkpoint 1

This project defines nine Mongoose collections in `backend/models/index.js`:
Users, Companies, Contacts, Leads, Activities, Campaigns, CampaignAccounts, Tasks, Notifications.

```mermaid
erDiagram
 USERS ||--o{ LEADS : assigned_to
 USERS ||--o{ TASKS : assigned_to
 USERS ||--o{ NOTIFICATIONS : receives
 USERS ||--o{ CAMPAIGNS : creates
 COMPANIES ||--o{ CONTACTS : includes
 COMPANIES ||--o{ LEADS : includes
 CONTACTS ||--o{ LEADS : associated_with
 COMPANIES ||--o{ ACTIVITIES : tracks
 CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : contains
 COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : targeted_by
```

## Explicit implementation decisions
- Public registration never accepts a role. The first account becomes Admin; remaining accounts are Sales Representatives. **Secure bootstrap must be implemented before public production deployment.**
- Activity deduplication is based on a required client-generated unique `eventId`.
- `repeated_visit` is an explicit event; automatic repeated-session detection is not yet implemented.
- Intent: sum of persisted event weights, capped at 100. Classification: Low 0–39, Medium 40–69, High 70–100.
- Pipeline: sum of non-converted, non-lost lead opportunity values.
- JWT tokens live 8 hours; logout currently removes the client's session token but does not revoke it server-side.
- Public demo ERP website, secure public ingestion, reminders, campaign threshold notifications, final campaign metrics, and complete analytics are not yet implemented.
