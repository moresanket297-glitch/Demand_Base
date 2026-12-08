# MarketPulse – System Architecture

> **Document purpose:** This document describes the proposed logical architecture and end-to-end data flows required by the MarketPulse project specification. It is a design document, not evidence that these components have already been implemented in this repository.

## 1. Product scope

MarketPulse is an educational B2B sales and marketing intelligence platform inspired by account-based marketing concepts. It is intended to help a business:

- Maintain target-company (account) records and associated contacts.
- Manage leads, ownership, status, notes, and follow-ups.
- Record activity from a demonstration ERP-software website.
- Calculate a rule-based buying-intent score for each company.
- Select target companies for marketing campaigns.
- Review sales and marketing metrics in a dashboard.
- Manage tasks and notifications.

The project specification requires a MERN application: MongoDB, Express.js, React.js, and Node.js. It also identifies JWT, bcrypt, Mongoose, React Router, Axios or Fetch, a charting library, and Socket.IO for real-time notifications.

## 2. System context and high-level architecture

The system has two browser-facing experiences:

1. **MarketPulse application:** used by administrators, sales managers, sales representatives, and marketing managers.
2. **Demonstration ERP website:** a fictional business website whose tracked page visits, brochure downloads, and enquiry submissions are sent to the MarketPulse backend.

Both experiences communicate with the backend over HTTP APIs. The backend owns authentication checks, authorization, validation, business rules, persistence, intent scoring, and analytics queries.

```mermaid
flowchart LR
    U[Admin / Sales / Marketing Users] --> FE[React MarketPulse UI]
    V[Demonstration ERP Website Visitor] --> DEMO[Demo Website]
    FE -->|REST API| API[Node.js + Express API]
    DEMO -->|Activity events / enquiry| API
    API --> AUTH[Authentication and RBAC Middleware]
    AUTH --> CTRL[Routes and Controllers]
    CTRL --> SVC[Business Services]
    SVC --> DB[(MongoDB via Mongoose)]
    SVC --> SCORE[Intent Scoring Service]
    SVC --> ANALYTICS[Analytics Queries]
    SVC --> NOTIFY[Notification Service]
    NOTIFY --> DB
    NOTIFY --> WS[Socket.IO]
    WS --> FE
```

This is a logical design derived from the project requirements. Exact deployment topology, hosting provider, and production infrastructure are not specified.

## 3. Technology responsibilities

| Layer | Specified technologies | Responsibility |
|---|---|---|
| User interface | React.js, JavaScript, HTML5, CSS3, Tailwind CSS or Bootstrap | Pages, forms, tables, reusable UI, loading and error states |
| Navigation and client API | React Router, Axios or Fetch | Client-side navigation and backend communication |
| Visualization | Recharts or Chart.js | Dashboard charts |
| Server | Node.js and Express.js | REST endpoints and request lifecycle |
| Authentication | JWT and bcrypt | Token-based authentication and password hashing |
| Data access | Mongoose | MongoDB schemas, validation, references, and queries |
| Database | MongoDB | Persistent application records |
| Real-time updates | Socket.IO | Live notification delivery |
| Optional uploads | Multer | File uploads where the application needs them |
| Development tools | Git, GitHub, Postman | Version control and API testing |

The specification permits either Tailwind CSS or Bootstrap, Axios or Fetch, and Recharts or Chart.js. It does not select one option, so this document does not claim a specific choice has been made.

## 4. Backend component boundaries

The required suggested backend structure is:

```text
backend/
  config/
  models/
  controllers/
  routes/
  middleware/
  services/
  utils/
  app.js
  server.js
```

Responsibilities within that structure:

- **config/** – database and application configuration.
- **models/** – Mongoose schemas for users, companies, contacts, leads, activities, campaigns, campaign accounts, tasks, and notifications.
- **routes/** – REST path and HTTP-method definitions. Routes should delegate rather than contain business logic.
- **controllers/** – translate HTTP requests into service calls and HTTP responses.
- **services/** – business operations such as lead assignment, activity processing, intent scoring, campaign targeting, analytics, tasks, and notifications.
- **middleware/** – JWT authentication, role authorization, request validation, and centralized error handling.
- **utils/** – shared helpers that do not belong to a specific business service.
- **app.js** – Express application configuration and middleware/route registration.
- **server.js** – server startup and database connection lifecycle; Socket.IO may be attached to the HTTP server when implemented.

The exact module filenames and internal interfaces are implementation choices and are not prescribed by the project brief.

## 5. Data model and collection relationships

The project brief names these MongoDB collections:

| Collection | Purpose | Main relationships described by the brief |
|---|---|---|
| Users | Application users and roles | Users own or are assigned leads, tasks, and notifications; users create campaigns |
| Companies | Target business accounts | A company can have multiple contacts, activities, and leads |
| Contacts | People at target companies | Each contact is associated with a company |
| Leads | Potential sales opportunities | A lead is associated with a company and a contact, and assigned to a sales representative |
| Activities | Tracked website events | Activity is associated with a company or visitor identity |
| Campaigns | Marketing campaigns | Campaigns select target companies and have a creator |
| CampaignAccounts | Companies associated with campaigns | Links campaigns and companies |
| Tasks | Follow-up work | Tasks can be assigned to users and associated with companies or leads |
| Notifications | Persisted user notifications | Notifications are associated with users |

### Relationship view

```mermaid
erDiagram
    USERS ||--o{ LEADS : assigned_to
    USERS ||--o{ TASKS : assigned_to
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ CAMPAIGNS : creates
    COMPANIES ||--o{ CONTACTS : has
    COMPANIES ||--o{ LEADS : has
    CONTACTS ||--o{ LEADS : associated_with
    COMPANIES ||--o{ ACTIVITIES : has
    CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : selects
    COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : selected_in
    COMPANIES ||--o{ TASKS : related_to
    LEADS ||--o{ TASKS : related_to
```

The diagram expresses conceptual relationships from the requirements. The final Mongoose reference fields, cardinality constraints, indexes, and validation rules must be confirmed during database design. The brief explicitly requires that database schema/ER design be completed before full backend development.

### Important company fields

The brief identifies company name, website, industry, location, employee count, annual revenue, company size, status, intent score, and creation date.

### Important lead fields and stages

Leads must be associated with a company and contact, assigned to a sales representative, and support notes and follow-ups. Required stages are **New, Contacted, Qualified, Proposal, Negotiation, Converted,** and **Lost**.

## 6. Authentication and authorization flow

1. A user submits registration or login details from the React interface.
2. The frontend sends the request to the authentication API.
3. The backend validates the input.
4. For registration, the password is hashed with bcrypt before persistence; plain-text passwords must not be stored.
5. For login, the backend verifies the submitted password against the stored hash.
6. On successful login, the backend issues a JWT.
7. The frontend uses the authenticated session/token when calling protected APIs.
8. Backend authentication middleware validates the token on each protected request.
9. Role-based authorization checks whether the user's role is allowed to perform the requested operation.
10. The backend returns only authorized data; the frontend also protects page navigation, but frontend route protection is not a substitute for backend checks.

The brief requires these roles:

- **Admin:** user and role management, all companies/leads/campaigns, application-wide analytics, and settings.
- **Sales Manager:** company accounts, representative management, assignment of companies/leads, conversion monitoring, and sales analytics.
- **Sales Representative:** assigned companies and leads, activity viewing, lead status updates, follow-up tasks, notes, and interactions.
- **Marketing Manager:** campaigns, target audiences, target-company selection, campaign performance, and marketing analytics.

The exact permission matrix for every individual endpoint should be documented during implementation. Do not infer that every role can access every record.

## 7. Core end-to-end business flows

### 7.1 Company and contact onboarding

1. An authorized user opens the Companies page.
2. The React form validates required fields and submits company data.
3. The Express API authenticates and authorizes the request.
4. The backend validates and persists the company in MongoDB.
5. The company appears in the paginated company listing.
6. An authorized user creates contacts associated with that company.
7. Company details show the company record and its associated contacts and activity timeline.

### 7.2 Lead management

1. An authorized user creates a lead.
2. The lead is associated with a company and a contact.
3. A sales representative is assigned.
4. The representative views assigned leads and records notes or follow-up tasks.
5. The representative updates the lead through the specified stages.
6. Sales managers can review team leads and conversion progress.
7. Lead status changes can generate notifications.

### 7.3 Demonstration website activity tracking

The demonstration website contains a homepage, product page, pricing page, about page, contact page, and brochure download option.

Tracked event types specified in the brief:

| Event | When it is recorded |
|---|---|
| Homepage Visit | Visitor opens the homepage |
| Product Page Visit | Visitor views product details |
| Pricing Page Visit | Visitor views pricing |
| Brochure Download | Visitor downloads a brochure |
| Contact Form Submission | Visitor submits an enquiry |
| Repeated Visit | Visitor returns to the demonstration website |

An activity record should carry a company ID or associated visitor ID, event type, visited page, timestamp, session identifier, and optional event metadata.

Flow:

1. A visitor opens or interacts with a tracked demonstration website page.
2. The demo website sends an event to the activity-recording API.
3. The backend validates the event and its association with a simulated company or visitor.
4. The backend records the activity in the Activities collection.
5. The intent scoring service processes the event without accidentally processing the same event twice.
6. The related company's intent score is updated.
7. The activity becomes visible in the company's activity timeline.

For this educational project, the brief permits simulated company identities or associating visitors through a demonstration form. It explicitly does **not** require commercial-grade anonymous visitor identification or IP-based company enrichment.

### 7.4 Buying-intent scoring

The initial rule weights are:

| Activity | Points |
|---|---:|
| Homepage Visit | +5 |
| Product Page Visit | +10 |
| Pricing Page Visit | +20 |
| Brochure Download | +15 |
| Contact Form Submission | +30 |
| Repeated Website Visits | +10 |

The score is normalized to a maximum of 100. Classification:

- **0–39:** Low Intent
- **40–69:** Medium Intent
- **70–100:** High Intent

The brief's example totals 80 points for one homepage visit, one product visit, one pricing visit, one brochure download, and one contact-form submission, resulting in High Intent.

The backend is responsible for scoring. The score must update when activities are recorded, be visible in company listings and details, support sorting, and include a score breakdown. Duplicate event processing must be prevented. The precise duplicate-event key and whether repeated visits are counted per session or per event are not specified and must be decided and documented during implementation.

### 7.5 Campaign targeting and measurement

1. A marketing manager creates a campaign and defines audience criteria.
2. Criteria may include target industry, location, minimum intent score, and company size.
3. The backend identifies matching companies from stored company data.
4. Selected companies are associated with the campaign through CampaignAccounts.
5. The campaign tracks its status: Draft, Active, or Completed.
6. Campaign analytics display targeted companies, targeted contacts, enquiries, converted leads, and conversion rate.

Email delivery and advertising integrations are not mandatory. The brief permits campaign engagement to be simulated or recorded through the demonstration website.

### 7.6 Dashboard analytics

The dashboard obtains its metrics from backend APIs and database records. Required metrics include total companies, contacts, leads, high-intent accounts, active campaigns, converted leads, conversion rate, and estimated open-opportunity pipeline value.

Required charts:

- Leads by status.
- Companies by industry.
- Monthly lead generation.
- Campaign performance.
- High-intent companies.
- Sales representative performance.

The backend should use MongoDB aggregation pipelines for relevant analytical queries. Dashboard data must not be hardcoded; it should reflect stored records and respect user permissions.

### 7.7 Tasks and notifications

1. A user creates a task and associates it with a user, company, or lead as applicable.
2. The task stores its due date and status.
3. Users can view pending and overdue tasks and mark work completed.
4. The system creates notifications for the specified events: a high-intent company, a newly assigned lead, an approaching task due date, a lead status change, or a campaign reaching its target.
5. Notifications are persisted in MongoDB.
6. Socket.IO delivers real-time updates to the relevant frontend user.
7. Users can view previous notifications from the Notifications page.

The brief does not prescribe a scheduler or exact due-date evaluation mechanism; that implementation choice remains open.

## 8. API boundary

The project brief provides these initial REST API references:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/users` | Get users |
| GET | `/api/companies` | Get companies |
| POST | `/api/companies` | Create company |
| GET | `/api/companies/:id` | Get company details |
| PUT | `/api/companies/:id` | Update company |
| DELETE | `/api/companies/:id` | Delete company |
| GET | `/api/contacts` | Get contacts |
| POST | `/api/contacts` | Create contact |
| GET | `/api/leads` | Get leads |
| POST | `/api/leads` | Create lead |
| PUT | `/api/leads/:id` | Update lead |
| GET | `/api/activities` | Get activities |
| POST | `/api/activities` | Record activity |
| GET | `/api/campaigns` | Get campaigns |
| POST | `/api/campaigns` | Create campaign |
| GET | `/api/tasks` | Get tasks |
| POST | `/api/tasks` | Create task |
| GET | `/api/notifications` | Get notifications |
| GET | `/api/analytics/dashboard` | Get dashboard analytics |

Additional endpoints will be needed for all listed CRUD operations and features such as profile/password changes, campaign updates, task updates, and lead assignment. Their exact paths and payload contracts are not specified in the brief and should be designed and documented rather than assumed.

## 9. Cross-cutting requirements

### Security

- Hash passwords and never store plain-text passwords.
- Protect private APIs and enforce backend role-based access.
- Validate user input on the backend.
- Do not expose sensitive information in API responses.
- Store secrets in environment variables.
- Validate MongoDB ObjectIds and handle missing records.
- Prevent unauthorized data modification.

### Reliability and error handling

- Use centralized error handling and appropriate HTTP status codes.
- Handle invalid requests and missing records consistently.
- Provide meaningful frontend error and success messages.
- Include loading states and failed-request handling.

### Performance

- Use server-side pagination for large datasets.
- Support backend search, filtering, and sorting.
- Create indexes for frequently queried fields after query patterns are understood.
- Avoid unnecessary API calls and React re-renders.
- Use MongoDB aggregation pipelines for relevant analytics.

### Testing

Use Postman for backend API testing. Verify authentication, role permissions, CRUD flows, activity recording, intent score calculation, campaign targeting, dashboard analytics, task completion, and notification generation. Verify that the frontend handles failed API requests.

## 10. Scope boundaries and unresolved design decisions

The project brief does not define the following details. They must not be treated as already decided:

- The final repository source-code structure beyond the suggested backend folders.
- Exact Mongoose field definitions, indexes, and API request/response schemas.
- The chosen CSS framework, HTTP client, and charting library.
- The JWT storage and refresh-token strategy.
- The exact role-to-endpoint permission matrix.
- The duplicate-event identity rule and repeated-visit counting window.
- The task reminder scheduler or background-job mechanism.
- Hosting provider, deployment topology, CI/CD, and production observability.
- A specific AI provider or model for optional AI extensions.

AI account summaries, AI sales assistant, natural-language search, advanced intent scoring, and AI campaign generation are optional extensions, not prerequisites for the core application.

## 11. Reference

This architecture document is based on the supplied **PROJECT DOCUMENTATION** brief for MarketPulse, especially its technology requirements, user roles, modules, database design, API requirements, non-functional requirements, milestones, and final workflow.
