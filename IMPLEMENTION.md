# MarketPulse – Implementation Plan and End-to-End Flow

> **Status note:** This document translates the supplied project brief into an implementation sequence. It describes what should be built and how the modules should interact. It does not claim that the repository currently contains a working MERN application. The project brief does not provide source code, exact schemas, or completed implementation details.

## 1. Implementation goal

Build MarketPulse as a MERN-based B2B sales and marketing intelligence application. Implement the required features in stages, keeping business logic on the backend and using MongoDB records as the source of truth for lists, scores, and analytics.

The implementation sequence follows the milestones in the project brief:

1. Requirement analysis and UI/database planning.
2. Frontend foundation.
3. Backend foundation and database.
4. Authentication and authorization.
5. Core business functionality.
6. Analytics, tasks, and notifications.
7. Testing and deployment.

## 2. Before coding: confirm scope and design

### 2.1 Confirm required modules

The core implementation includes:

- Authentication and user management.
- Company/account management.
- Contact and lead management.
- Demonstration website and activity tracking.
- Buying-intent scoring.
- Marketing campaign management.
- Analytics dashboard.
- Task management and notifications.

AI-powered account summaries, AI sales assistance, natural-language search, advanced intent scoring, and AI campaign generation are optional extensions. Do not make them dependencies for the core release.

### 2.2 Prepare design artifacts

Before full backend development, prepare:

- Application workflow.
- UI wireframes.
- MongoDB collection/schema design.
- ER diagram.
- API endpoint and request/response documentation.
- Role/permission matrix.

The specification explicitly requires database schema or ER-diagram submission before proceeding with complete backend development.

## 3. Suggested repository organization

The project brief specifies the following backend structure. The frontend structure below is a practical organization proposal, not a mandated existing repository layout.

```text
project-root/
  frontend/
    src/
      components/
      pages/
      layouts/
      routes/
      services/
      context/
      hooks/
      utils/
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
  README.md
  ARCHITECHTURE.MD
  IMPLEMENTION.md
  .env.example
```

Create only folders and files that are actually needed. Keep route definitions separate from business logic. Do not commit real credentials or secrets.

## 4. Build sequence

### Step 1 – Initialize the MERN application

**Frontend**
- Set up a React application.
- Add React Router for page navigation.
- Choose one styling option: Tailwind CSS or Bootstrap.
- Choose one API client: Axios or Fetch.
- Choose one chart library: Recharts or Chart.js.
- Create a shared layout, navigation, reusable form controls, tables, and feedback components.

**Backend**
- Set up Node.js and Express.
- Configure the Express application and server entry point.
- Add configuration loading and MongoDB connection setup.
- Add centralized error handling.
- Keep environment-specific values outside source code.

**Completion check:** frontend and backend start independently, and the backend can establish a MongoDB connection using configured credentials. The exact scripts and package versions are implementation decisions.

### Step 2 – Design and implement MongoDB models

The required collections are:

1. Users
2. Companies
3. Contacts
4. Leads
5. Activities
6. Campaigns
7. CampaignAccounts
8. Tasks
9. Notifications

For each Mongoose schema:
- Define fields and appropriate data types.
- Mark required fields and add validation.
- Use references for related records where appropriate.
- Add timestamps.
- Add indexes for frequently queried fields.
- Avoid unnecessary duplicated data.

Relationships required by the brief:
- A company can have multiple contacts.
- A lead is associated with a company and a contact.
- A lead is assigned to a sales representative.
- An activity is associated with a company or visitor identity.
- CampaignAccounts associates companies with campaigns.
- Tasks can be assigned to users and associated with companies or leads.
- Notifications are maintained for users.

**Completion check:** schema design and relationship diagram are reviewed before building the full API.

### Step 3 – Implement authentication and role authorization

Required backend capabilities:
- User registration.
- User login and logout flow.
- Password hashing with bcrypt.
- JWT-based authentication.
- Protected backend APIs.
- User profile management.
- Password change functionality.
- Role-based authorization.

Implementation flow:
1. Validate registration input.
2. Hash the password before saving the user.
3. On login, verify the password against the stored hash.
4. Issue a JWT after successful authentication.
5. Validate the token in backend middleware for protected requests.
6. Check the user's role before allowing restricted operations.
7. Return appropriate errors for invalid credentials, missing/invalid tokens, and insufficient permissions.

Frontend flow:
1. Display registration and login forms.
2. Validate form input and show meaningful errors.
3. Maintain the authenticated application state using the chosen session/token approach.
4. Protect authenticated pages with route guards.
5. Handle expired or invalid authentication state.

**Important:** frontend route guards improve navigation, but authorization must always be enforced by the backend.

Roles to implement:

| Role | Required responsibility |
|---|---|
| Admin | Manage users and roles; view all companies, leads, campaigns, and application-wide analytics; manage settings |
| Sales Manager | View company accounts; manage representatives; assign companies and leads; monitor conversion and sales performance |
| Sales Representative | View assigned companies and leads; view activities; update lead status; create follow-ups; record notes and interactions |
| Marketing Manager | Create campaigns; define target audiences; select companies; monitor campaign performance and marketing analytics |

Create and test an explicit permission matrix for individual endpoints; the brief describes role responsibilities but does not enumerate every endpoint permission.

### Step 4 – Build company/account management

Implement:
- Create company.
- List companies.
- View company details.
- Update company.
- Delete or archive company.
- Search by company name.
- Filter by industry, location, size, and status.
- Sort by intent score and revenue.
- Backend pagination.

Company information specified in the brief:
- Company name and website.
- Industry and location.
- Approximate employee count.
- Estimated annual revenue.
- Company size: Small, Medium, or Large.
- Status: Prospect, Customer, or Inactive.
- Intent score and creation date.

End-to-end flow:
1. User opens Companies.
2. Frontend requests the company list with search/filter/sort/page parameters.
3. Backend authenticates and authorizes the user.
4. Backend validates query parameters and queries MongoDB.
5. Backend returns the page of records and pagination information.
6. Frontend displays the results.
7. On create/update, the frontend submits the form and refreshes or updates the displayed data after a successful response.

**Completion check:** records persist in MongoDB and search, filtering, sorting, and pagination operate on backend data.

### Step 5 – Build contacts and leads

**Contacts**
- Add, edit, delete, list, and search contacts.
- Associate each contact with a company.
- Store first name, last name, email, phone, designation, company association, and creation timestamp.

**Leads**
- Create a lead.
- Associate it with a company and contact.
- Assign it to a sales representative.
- Update its status.
- Add notes and schedule follow-ups.
- Track conversion.

Required lead statuses, in order:
1. New
2. Contacted
3. Qualified
4. Proposal
5. Negotiation
6. Converted
7. Lost

End-to-end flow:
1. Authorized user selects a company and contact.
2. User creates a lead and assigns a representative.
3. Backend validates the referenced company/contact/user.
4. Lead is persisted.
5. Assigned representative views the lead.
6. Representative adds notes, creates follow-up tasks, and updates status.
7. Sales managers view leads across their teams, subject to authorization.
8. A lead status change can trigger a notification.

**Completion check:** company/contact associations, assignments, status changes, and lead listing work using persisted records.

### Step 6 – Create the demonstration ERP website and activity tracking

The demo website must contain:
- Homepage.
- Product page.
- Pricing page.
- About page.
- Contact page.
- Brochure download option.

Track these actions:
- Homepage visit.
- Product page visit.
- Pricing page visit.
- Brochure download.
- Contact form submission.
- Repeated website visit.

Activity record fields required by the brief:
- Company ID or associated visitor ID.
- Event type.
- Visited page.
- Timestamp.
- Session identifier.
- Optional event metadata.

Event flow:
1. Visitor uses the demonstration ERP website.
2. The page or interaction creates the corresponding event.
3. The demo website sends the event to the MarketPulse activity API.
4. Backend validates the event and its simulated company/visitor association.
5. Backend records the event in Activities.
6. Backend makes the event available in the company's activity timeline.
7. A new activity is passed to the intent scoring process.

For an enquiry submission, the backend records the activity and may optionally create a lead, as specified by the brief.

**Scope boundary:** use simulated company identities or a demonstration form to associate a visitor with a company. Do not claim anonymous visitor identification, IP-based company enrichment, or commercial-grade identity resolution; these are explicitly outside the educational project's required scope.

**Completion check:** each specified demo-site action creates a corresponding persisted activity that can be viewed in the relevant company timeline.

### Step 7 – Implement the buying-intent scoring service

Implement the scoring logic on the backend.

Initial activity weights:

| Activity | Points |
|---|---:|
| Homepage Visit | +5 |
| Product Page Visit | +10 |
| Pricing Page Visit | +20 |
| Brochure Download | +15 |
| Contact Form Submission | +30 |
| Repeated Website Visits | +10 |

Processing flow:
1. Activity API receives an event.
2. Validate the event and its associated company/visitor.
3. Check whether this event has already been processed.
4. Persist/process the event according to the chosen transaction/idempotency approach.
5. Apply the matching activity weight.
6. Normalize the company's score so it cannot exceed 100.
7. Persist the updated score and the score breakdown.
8. Return or expose the updated score to authorized company views.
9. If the company newly qualifies as high intent, generate the required notification.

Classification:

| Normalized score | Classification |
|---:|---|
| 0–39 | Low Intent |
| 40–69 | Medium Intent |
| 70–100 | High Intent |

The project brief requires duplicate event processing to be prevented, but does not specify the unique event identifier or exact repeated-visit counting window. Decide those rules during implementation and document them. Do not silently invent a rule and present it as part of the original specification.

**Completion check:** backend tests verify each weight, the 100-point cap, all three classifications, score breakdown, and duplicate-event protection.

### Step 8 – Implement marketing campaigns

Campaign information specified:
- Campaign name and description.
- Target industry and location.
- Minimum intent score.
- Start date and end date.
- Status: Draft, Active, or Completed.
- Created-by user.

Required capabilities:
- Create, edit, delete, or archive campaigns.
- Define the target audience.
- Select companies.
- View associated companies.
- Track campaign status and performance.

Targeting flow:
1. Marketing manager creates a campaign and selects criteria.
2. Backend validates criteria and role permissions.
3. Backend queries companies matching the criteria.
4. User reviews and selects target companies.
5. Selected company associations are stored in CampaignAccounts.
6. Campaign details show the selected accounts.
7. Campaign analytics aggregate targeted companies, targeted contacts, enquiries, converted leads, and conversion rate.

Email delivery and advertising integrations are not mandatory. Campaign engagement may be simulated or recorded through the demonstration website.

**Completion check:** campaign CRUD, audience selection, company association, and required campaign metrics work against database records.

### Step 9 – Build analytics dashboard

Required summary metrics:
- Total companies.
- Total contacts.
- Total leads.
- High-intent companies.
- Active campaigns.
- Converted leads.
- Conversion rate.
- Estimated value of open opportunities (revenue pipeline).

Required charts:
- Leads by status.
- Companies by industry.
- Monthly lead generation.
- Campaign performance.
- High-intent companies.
- Sales representative performance.

Implementation flow:
1. React dashboard requests the dashboard analytics API.
2. Backend authenticates and determines the user's data scope.
3. Backend queries MongoDB and uses aggregation pipelines where appropriate.
4. Backend returns metrics and chart-ready grouped data.
5. React renders the metrics and charts.
6. Dashboard data is refreshed when the user reloads or when the application implements an appropriate refresh strategy.

Do not hardcode dashboard metrics or chart values. They must reflect database records. The exact formula for estimated pipeline value is not defined in the brief and must be specified before implementation.

**Completion check:** create/update underlying records and verify that the dashboard reflects the database state and respects user permissions.

### Step 10 – Implement tasks and notifications

Task capabilities:
- Create tasks and assign them to users.
- Associate tasks with companies or leads.
- Set due dates.
- Update status.
- Mark completed.
- View pending and overdue tasks.

Required task statuses:
- Pending
- In Progress
- Completed
- Overdue

Generate notifications for:
- A high-intent company being identified.
- A new lead being assigned.
- A follow-up task approaching its due date.
- A lead changing status.
- A campaign reaching its target.

Notification flow:
1. A business operation triggers a notification event.
2. Notification service creates a persistent notification record in MongoDB.
3. Socket.IO sends a real-time notification to the relevant user.
4. React displays the update.
5. Notifications page loads stored notification records so users can view previous notifications.

The brief requires Socket.IO and persisted notifications. It does not define the background scheduler for approaching due dates or the exact campaign-target threshold; those details need an explicit implementation decision.

**Completion check:** verify each trigger, persistence, recipient authorization, real-time delivery, and historical notification listing.

### Step 11 – Complete frontend pages and navigation

Pages specified in the brief:

| Page | Purpose |
|---|---|
| Login | User authentication |
| Register | New user registration |
| Dashboard | Business overview |
| Companies | Company listing |
| Company Details | Company information and activity timeline |
| Contacts | Contact management |
| Leads | Lead management |
| Campaigns | Marketing campaign management |
| Campaign Details | Campaign performance |
| Tasks | Follow-up management |
| Notifications | User notifications |
| User Management | Admin user management |
| Profile | User profile |

Frontend requirements:
- Reusable components and consistent layout.
- React Router navigation.
- Forms with validation.
- Backend API integration.
- Loading states and error handling.
- Success/failure messages.
- Responsive layouts.
- Appropriate application state management.
- Paginated tables and debounced search where appropriate.
- Authentication-aware and role-aware page access.

### Step 12 – Testing

Use Postman for API testing and test frontend error handling.

Required test coverage:
1. Registration with valid and invalid information.
2. Login with correct and incorrect credentials.
3. Unauthorized API access.
4. Role-based permissions.
5. Company creation, modification, and deletion.
6. Contact and lead management.
7. Activity recording.
8. Intent score calculation.
9. Campaign creation and filtering.
10. Dashboard analytics.
11. Task creation and completion.
12. Notification generation.

Also verify:
- Invalid MongoDB ObjectIds.
- Missing records.
- Backend validation failures.
- Duplicate activity events.
- Pagination/filter/sort combinations.
- Unauthorized data modification.
- Failed API requests and frontend loading/error states.

### Step 13 – Deployment and final delivery

The project brief expects:
- GitHub repository with frontend and backend source.
- Project documentation.
- Database design.
- API documentation with request/response details.
- Postman collection.
- A sample `.env.example` file.
- Deployed application URL.
- Project presentation.
- Demo video.

Before sharing:
- Remove secrets and credentials from tracked files.
- Include only placeholder environment variable names in `.env.example`.
- Verify setup instructions from a clean environment.
- Test the deployed frontend and backend.
- Confirm that the database is configured securely.

The hosting provider, deployment platform, CI/CD process, and production infrastructure are not specified in the project brief; select and document them when deployment is planned.

## 5. End-to-end user journey

The complete business flow expected by the project brief is:

```mermaid
flowchart TD
    A[Admin creates users and roles] --> B[Authorized user adds target companies]
    B --> C[Contacts are associated with companies]
    C --> D[Sales team creates and manages leads]
    D --> E[Visitor interacts with demo ERP website]
    E --> F[Demo website sends activity events]
    F --> G[Backend stores activities]
    G --> H[Backend calculates intent score]
    H --> I[High-intent companies are prioritized]
    I --> J[Marketing manager creates targeted campaign]
    J --> K[Campaign accounts and engagement are tracked]
    D --> L[Sales representatives manage follow-up tasks]
    H --> M[Notifications are persisted and sent]
    J --> N[Campaign analytics are calculated]
    L --> O[Managers review dashboard metrics]
    M --> O
    N --> O
```

In sequence form:

1. Administrator creates users and assigns roles.
2. Authorized users add potential customer companies.
3. Contacts are linked to companies.
4. Sales representatives manage leads and interactions.
5. The demonstration website records visitor activities.
6. Backend scoring updates company buying intent.
7. High-intent companies are identified and prioritized.
8. Marketing managers create campaigns for matching companies.
9. Sales representatives receive notifications and manage follow-ups.
10. Managers monitor sales and marketing performance through analytics.

## 6. Suggested delivery checkpoints

| Checkpoint | Deliverable | Evidence to verify |
|---|---|---|
| 1. Planning | Workflow, wireframes, schema, ER diagram | Reviewed design artifacts |
| 2. Frontend foundation | React setup, navigation, layouts, initial pages | Pages render and navigation works |
| 3. Backend foundation | Express server, MongoDB connection, Mongoose models, REST APIs | APIs respond and persist data |
| 4. Authentication | Registration, login, JWT, password hashing, protected routes | Auth and role tests pass |
| 5. Core modules | Contacts, leads, activity tracking, intent scoring, campaigns | End-to-end business flow works |
| 6. Advanced core modules | Analytics, tasks, notifications, Socket.IO | Metrics and notifications use stored data |
| 7. Release | Testing, bug fixing, deployment, demonstration | Test evidence and working deployment |

## 7. Decisions that must be made explicitly

The source brief leaves several implementation details open. Record decisions before relying on them:

- Final frontend and backend folder/file names.
- Exact Mongoose fields, references, indexes, and validation rules.
- Exact API request/response contracts and additional endpoints.
- JWT lifecycle, storage, and logout invalidation approach.
- Endpoint-level permission matrix.
- Activity event identity and duplicate-event policy.
- Repeated-visit counting definition.
- Pipeline-value calculation.
- Task due-date reminder scheduling.
- Campaign target threshold and trigger semantics.
- Hosting and deployment approach.
- Whether optional AI features will be attempted after the core scope.

These are design decisions, not facts supplied by the project brief.

## 8. Definition of a complete core implementation

The core project can be considered functionally complete when:

- Users can authenticate and are restricted by their roles.
- Companies, contacts, and leads can be managed with their required relationships.
- The demo website sends the specified activity events.
- Activities appear in company timelines.
- Backend intent scoring applies the specified rules, cap, classifications, and duplicate protection.
- Campaigns can select target companies and display the required metrics.
- Dashboard values come from database records and are permission-scoped.
- Tasks can be assigned and completed.
- Required notifications are persisted and delivered through Socket.IO.
- Required API and frontend tests have been run.
- Documentation, environment example, API details, and delivery artifacts are prepared.

This checklist describes the required outcome; it should only be marked complete after the corresponding feature has been implemented and tested.

## 9. Source

Prepared from the supplied **PROJECT DOCUMENTATION** PDF for MarketPulse. The document's requirements and terminology are retained; unspecified implementation details are called out rather than invented.
