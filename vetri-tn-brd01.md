# BUSINESS REQUIREMENTS DOCUMENT (BRD)
# VETRI TAMIL NADU WEBSITE & MAKKAL ARANGAM
## Integrated AI-Powered Citizen Engagement and Government Information Platform

**Document Version:** 1.0  
**Document Status:** Baseline Requirements  
**Project:** Vetri Tamil Nadu and Makkal Arangam  
**Government Reference:** G.O. (Ms) No. 31, dated 24.11.2026  
**Department:** Artificial Intelligence, Information Technology and Digital Services Department, Government of Tamil Nadu  
**Implementation Agency:** Tamil Nadu e-Governance Agency (TNeGA)  
**Target Platforms:** Responsive Web Application, Progressive Web Application (PWA), Future Android and iOS Applications  
**Primary Languages:** Tamil and English

---

# 1. EXECUTIVE SUMMARY

## 1.1 Project Overview

The Vetri Tamil Nadu platform is envisioned as a unified government information and citizen engagement ecosystem.

The platform consists of two independently developed but interoperable digital applications:

1. **Vetri Tamil Nadu Website:** A central repository for government departments, schemes, projects, assets, services, government information and public grievance-related information.

2. **Makkal Arangam:** A citizen engagement platform through which citizens can submit ideas, demands, complaints, comments, suggestions and feedback directly to the Government.

Both platforms will communicate through a common integration layer.

The objective is to establish a transparent, accessible, accountable and AI-enabled government engagement ecosystem.

## 1.2 Project Vision

Create a unified digital platform that connects Tamil Nadu citizens with government departments, public projects, schemes and services.

The system should enable citizens to participate in governance, communicate their requirements, evaluate public services and monitor government responses.

## 1.3 Primary Objectives

- Provide a single digital access point for Tamil Nadu Government information.
- Enable direct communication between citizens and Government.
- Allow citizens to submit public demands, ideas and grievances.
- Connect citizen feedback to specific government projects, schemes and assets.
- Introduce AI-based Tamil and English content moderation.
- Automatically route submissions to concerned departmental Nodal Officers.
- Track departmental response and SLA compliance.
- Generate Action Taken Reports (ATR) for citizens.
- Provide executive dashboards for government leadership.
- Improve transparency through project-wise and department-wise feedback.
- Support mobile-first digital governance.
- Establish a scalable foundation for future Android and iOS applications.

---

# 2. SOURCE AND REQUIREMENT CLASSIFICATION

All requirements must be classified using the following labels.

| Classification | Meaning |
|---|---|
| MANDATORY-GO | Explicitly stated in the Government Order |
| RECOMMENDED | Additional requirement recommended for a production-grade platform |
| ASSUMPTION | Temporary assumption requiring stakeholder confirmation |
| FUTURE | Requirement intended for a later release |

The development team must not represent recommended or assumed features as Government-approved requirements.

---

# 3. PROJECT SCOPE

## 3.1 In Scope

### Vetri Tamil Nadu Website

- Government homepage.
- Department directory.
- Government scheme directory.
- Government project directory.
- Government asset directory.
- Government services directory.
- Government orders and notifications.
- Departmental website integration.
- Know Your Government integration.
- Unified search.
- Project-wise information.
- Bilingual content management.

### Makkal Arangam

- Citizen registration and authentication.
- Citizen profile.
- Submission of ideas.
- Submission of public demands.
- Submission of complaints.
- Submission of comments.
- Scheme feedback.
- Public service feedback.
- Project-specific feedback.
- Citizen participation and signature collection.
- People's Forum workflow.
- Citizen submission tracking.
- Departmental response and ATR.
- Citizen notifications.

### AI Intelligence

- Tamil and English language detection.
- Natural Language Processing.
- Content moderation.
- Profanity filtering.
- Submission classification.
- Department identification.
- Project and scheme identification.
- Sentiment analysis.
- Duplicate submission detection (RECOMMENDED).
- AI-assisted analytics.

### Government Administration

- Department administration.
- Nodal Officer management.
- Content management.
- Workflow management.
- SLA management.
- Escalation.
- Executive dashboards.
- Analytics and reporting.
- Audit logs.

### Platform Infrastructure

- Common integration layer.
- REST APIs.
- Event-based communication.
- Identity integration.
- Security.
- Cloud infrastructure.
- Monitoring.
- Backup and disaster recovery.

## 3.2 Out of Scope

The following are not automatically included in the approved project scope:

- Rebuilding all departmental business applications.
- Developing every individual department's existing scheme application.
- Replacing existing government grievance platforms.
- Replacing TNSSO or Aadhaar infrastructure.
- Developing department-specific APIs where these are separately funded.
- Creating a new payment gateway unless separately approved.
- Introducing AI decisions that independently determine the legal validity of grievances.
- Autonomous approval or rejection of public demands.

Individual departmental systems should be integrated through approved APIs or data feeds.

---

# 4. STAKEHOLDERS

| Stakeholder | Responsibility |
|---|---|
| Mudhalvarin Mugavari Department / Public Department | Project Nodal Department and Data Fiduciary for citizen engagement |
| Directorate of e-Governance | Project owner and Data Fiduciary for Government website |
| Tamil Nadu e-Governance Agency | Software development and execution |
| Secretariat Departments | Departmental information ownership |
| Line Departments | Project, scheme and service information |
| Departmental PMUs | Departmental website and content management |
| Tamil Nadu Artificial Intelligence Mission | AI tools, tokens and knowledge partner |
| Chief Minister's Office | Executive-level monitoring |
| Chief Secretary | Government-wide monitoring |
| Secretaries | Department-level monitoring |
| District Collectors | District-level monitoring |
| Departmental Nodal Officers | Citizen submission processing |
| Citizens | Public participation and feedback |

---

# 5. USER ROLES AND ACCESS CONTROL

The system must implement Role-Based Access Control (RBAC).

## 5.1 Public Roles

### Role 1: Anonymous Visitor

Permissions:
- View public government information.
- Search schemes.
- Search projects.
- View published feedback.
- View public reports.
- Access department directories.

Restrictions:
- Cannot submit authenticated grievances.
- Cannot access private citizen information.
- Cannot access departmental administration.

### Role 2: Registered Citizen

Permissions:
- Maintain citizen profile.
- Submit ideas.
- Submit demands.
- Submit complaints.
- Comment on eligible public submissions.
- Submit project feedback.
- Submit scheme feedback.
- Participate in signature campaigns.
- Track submissions.
- View Action Taken Reports.
- Receive notifications.

### Role 3: Verified Citizen

Additional permissions:
- Participate in verified signature collection.
- Access participation workflows requiring identity verification.
- Submit eligible People's Forum requests.

Verification requirements must be configured according to the approved Government policy.

## 5.2 Government Roles

### Role 4: Super Administrator

- Manage platform configuration.
- Manage user roles.
- Manage departments.
- Manage system settings.
- Manage integration configuration.
- View audit logs.
- Manage application-wide access.

### Role 5: Department Administrator

- Manage departmental information.
- Manage departmental users.
- Assign Nodal Officers.
- Manage departmental submissions.
- View department analytics.
- Manage department content.

### Role 6: Departmental Nodal Officer

- View assigned submissions.
- Review citizen complaints.
- Update status.
- Add official remarks.
- Upload supporting documents.
- Publish Action Taken Reports.
- Request additional information.
- Escalate unresolved submissions.

### Role 7: District Administrator

- View district-level projects and feedback.
- Monitor district submissions.
- Monitor SLA compliance.
- Review district-level performance.

### Role 8: Content Administrator

- Create government content.
- Update schemes.
- Update projects.
- Manage announcements.
- Submit content for approval.
- Publish approved information.

### Role 9: AI Moderation Officer

- Review flagged submissions.
- Override AI moderation decisions.
- Approve or reject content for publication.
- Record moderation reasons.
- Review AI classification quality.

### Role 10: Executive Viewer

- Access authorised executive dashboards.
- View government-wide analytics.
- Review citizen sentiment.
- Monitor project-wise feedback.
- Review departmental SLA compliance.

Access to personal information must be restricted according to the approved data-access policy.

---

# 6. FUNCTIONAL REQUIREMENTS BY CATEGORY

# CATEGORY 01: GOVERNMENT INFORMATION PORTAL

**Priority:** Critical  
**Classification:** MANDATORY-GO

## Objective

Create a unified government information portal.

## Functional Requirements

| ID | Requirement | Description |
|---|---|---|
| VT-001 | Government Homepage | Display central government information |
| VT-002 | Department Directory | List Secretariat and Government Departments |
| VT-003 | Scheme Directory | Display schemes and benefits |
| VT-004 | Project Directory | Display government projects |
| VT-005 | Asset Directory | Display government assets |
| VT-006 | Government Services | Provide access to e-services |
| VT-007 | Government Orders | Publish Government Orders and notifications |
| VT-008 | KYG Integration | Integrate Know Your Government information |
| VT-009 | Department Website Integration | Integrate existing departmental websites |
| VT-010 | Unified Search | Search schemes, projects, services and assets |
| VT-011 | Project Details | Display individual project information |
| VT-012 | Scheme Details | Display eligibility, benefits and application links |
| VT-013 | Bilingual Content | Support Tamil and English |
| VT-014 | Responsive Interface | Support desktop, tablet and mobile |

## Required Screens

1. Government Homepage.
2. Department Directory.
3. Department Details.
4. Scheme Directory.
5. Scheme Details.
6. Project Directory.
7. Project Details.
8. Asset Directory.
9. Government Services.
10. Government Orders.
11. Search Results.
12. About Government.
13. Contact and Help.
14. Accessibility Information.

## Project Details Screen

The project page should support the following fields:

- Project ID.
- Project Name.
- Department.
- Implementing Agency.
- District.
- Location.
- Project Description.
- Project Category.
- Estimated Cost.
- Sanctioned Amount.
- Start Date.
- Expected Completion Date.
- Current Status.
- Latest Update.
- Supporting Documents.
- Related Government Orders.
- Citizen Feedback.
- Related Schemes.

The exact data fields must be confirmed with departments.

## Business Rules

- Every project must have a unique project identifier.
- Every project must have a responsible department.
- Citizen feedback must be linked to an existing project where applicable.
- Departmental content must be managed by authorised officials.
- Project status changes must be synchronised with Makkal Arangam.

---

# CATEGORY 02: MAKKAL ARANGAM - CITIZEN ENGAGEMENT

**Priority:** Critical  
**Classification:** MANDATORY-GO

## Objective

Allow citizens to directly communicate their ideas, demands, grievances and feedback to the Government.

## Functional Requirements

| ID | Requirement | Description |
|---|---|---|
| MA-001 | Citizen Registration | Create citizen accounts |
| MA-002 | Citizen Login | Authenticate citizens |
| MA-003 | Citizen Profile | Maintain citizen information |
| MA-004 | Submit Ideas | Allow suggestions to Government |
| MA-005 | Submit Demands | Allow public demands |
| MA-006 | Submit Complaints | Allow public complaints |
| MA-007 | Submit Comments | Enable discussion |
| MA-008 | Scheme Feedback | Collect feedback on schemes |
| MA-009 | Service Feedback | Collect public service feedback |
| MA-010 | Project Feedback | Collect project-specific feedback |
| MA-011 | Asset Feedback | Collect feedback about government assets |
| MA-012 | Document Upload | Support attachments, subject to approved policy |
| MA-013 | Submission Tracking | Allow citizens to track submissions |
| MA-014 | Citizen Notifications | Inform citizens about updates |
| MA-015 | Public Discussion | Enable moderated discussions |

## Submission Categories

The system must support:

1. Public Demand.
2. Public Grievance.
3. Government Scheme Feedback.
4. Government Project Feedback.
5. Government Service Feedback.
6. Public Infrastructure Feedback.
7. Citizen Suggestion.
8. Public Comment.
9. People's Forum Request.

## Citizen Submission Form

Required fields:

| Field | Type | Required |
|---|---|---|
| Submission Type | Dropdown | Yes |
| Subject | Text | Yes |
| Description | Long Text | Yes |
| Language | Auto-detected | Yes |
| Department | Auto-suggest / Select | Yes, after validation |
| District | Dropdown | As applicable |
| Project | Searchable selection | Conditional |
| Scheme | Searchable selection | Conditional |
| Location | Address / Map | As applicable |
| Supporting Documents | File Upload | Optional |
| Citizen Consent | Checkbox | Yes |
| Visibility Preference | Controlled selection | As applicable |

The platform should support Tamil text input and English text input.

## Citizen Dashboard

Display:

- Total submissions.
- Pending submissions.
- Submissions under review.
- Submissions assigned to departments.
- Submissions with published ATR.
- Closed submissions.
- People's Forum participation.
- Recent notifications.

## Citizen Submission Details

Display:

- Submission ID.
- Submission category.
- Submission date.
- Department.
- Related project or scheme.
- Current status.
- Timeline of actions.
- Department remarks.
- Action Taken Report.
- Notification history.

Personal information must not be exposed through public discussion or public indexing.

---

# CATEGORY 03: PEOPLE'S FORUM AND SIGNATURE MANAGEMENT

**Priority:** Critical  
**Classification:** MANDATORY-GO

## Objective

Enable citizens to collectively raise public demands and participate in the People's Forum mechanism.

## Government-Defined Thresholds

### 10,000 Signatures

Requests endorsed and uploaded with signatures of 10,000 people will be taken up by the Government for consideration.

### 5,00,000 Signatures

Requests supported by five lakh people will be taken up for consideration under the dedicated one-day Legislative Assembly discussion mechanism.

## Functional Requirements

| ID | Requirement | Description |
|---|---|---|
| PF-001 | People's Forum Registration | Register a public demand |
| PF-002 | Demand Submission | Create a public demand |
| PF-003 | Signature Collection | Collect citizen endorsements |
| PF-004 | Signature Verification | Verify eligible endorsements |
| PF-005 | Signature Counter | Display verified participation count |
| PF-006 | Threshold Monitoring | Monitor 10,000 and 5,00,000 thresholds |
| PF-007 | Government Consideration | Generate the eligible consideration workflow |
| PF-008 | Legislative Assembly Workflow | Support the five-lakh threshold mechanism |
| PF-009 | Citizen Notification | Notify relevant participants |
| PF-010 | Audit Trail | Record signature and threshold events |

## People's Forum Workflow

1. Citizen creates a public demand.
2. Submission undergoes moderation.
3. Eligible demand is published.
4. Other citizens review the demand.
5. Citizens provide endorsements.
6. Signature verification is performed.
7. Verified signature count is updated.
8. At 10,000 verified signatures, the Government consideration workflow is triggered.
9. At five lakh verified signatures, the Legislative Assembly discussion consideration workflow is triggered.
10. Relevant administrative actions are recorded.

## Important Business Rules

- Only eligible and verified endorsements should count.
- Duplicate signatures must be prevented.
- The signature verification method must be approved by Government.
- Signature count changes must be auditable.
- Threshold achievement must trigger a workflow, not an automatic Government approval.
- Legislative Assembly scheduling and approval remain subject to the authorised Government process.

---

# CATEGORY 04: AI-BASED CONTENT MODERATION AND NLP

**Priority:** Critical  
**Classification:** MANDATORY-GO

## Objective

Use AI/NLP to process citizen submissions in Tamil and English before public indexing.

## Functional Requirements

| ID | Requirement | Description |
|---|---|---|
| AI-001 | Language Detection | Identify Tamil and English |
| AI-002 | NLP Processing | Analyse submission text |
| AI-003 | Content Moderation | Identify inappropriate content |
| AI-004 | Profanity Filtering | Identify offensive language |
| AI-005 | Classification | Identify submission category |
| AI-006 | Department Detection | Identify concerned department |
| AI-007 | Project Detection | Identify related projects |
| AI-008 | Scheme Detection | Identify related schemes |
| AI-009 | Public Indexing | Publish eligible moderated content |
| AI-010 | Automatic Routing | Route submissions to Nodal Officers |
| AI-011 | Moderation History | Maintain decision history |
| AI-012 | Human Review | Support manual review |
| AI-013 | Sentiment Analysis | Analyse citizen sentiment |
| AI-014 | AI Confidence | Record classification confidence |
| AI-015 | Moderation Analytics | Monitor AI moderation performance |

## AI Processing Workflow

Citizen Submission  
↓  
Language Detection  
↓  
Text Normalisation  
↓  
NLP Processing  
↓  
Submission Classification  
↓  
Profanity and Content Moderation  
↓  
Project / Scheme / Department Identification  
↓  
AI Confidence Evaluation  
↓  
Approved / Manual Review / Restricted  
↓  
Public Indexing, where permitted  
↓  
Departmental Routing  
↓  
SLA Workflow

## AI Design Principles

- AI must support Tamil and English.
- AI must not independently determine the legitimacy of a public grievance.
- Low-confidence submissions must be routed for human review.
- AI moderation decisions must be auditable.
- Citizens should have a defined mechanism to challenge incorrect moderation.
- Sensitive personal information must be protected.
- The AI system must not generate fabricated Government responses.
- AI-generated content must be distinguishable from official departmental responses.

## Recommended AI Architecture

Create an independent AI service layer that supports:

- Language detection.
- Tamil NLP.
- English NLP.
- Classification.
- Moderation.
- Entity extraction.
- Sentiment analysis.
- Duplicate detection.
- Department recommendation.
- Search indexing.

AI providers and models must be configurable rather than hardcoded.

---

# CATEGORY 05: CROSS-PLATFORM INTEGRATION

**Priority:** Critical  
**Classification:** MANDATORY-GO

## Objective

Integrate Vetri Tamil Nadu and Makkal Arangam through a common linking mechanism.

## Functional Requirements

| ID | Requirement | Description |
|---|---|---|
| INT-001 | Common Integration Layer | Enable secure communication |
| INT-002 | Project Synchronisation | Synchronise project records |
| INT-003 | Scheme Synchronisation | Synchronise scheme records |
| INT-004 | Asset Synchronisation | Synchronise asset records |
| INT-005 | Unified Search | Search both platforms |
| INT-006 | Project Linking | Link feedback to project records |
| INT-007 | Scheme Linking | Link feedback to scheme records |
| INT-008 | Department Ownership | Inherit department ownership |
| INT-009 | Status Synchronisation | Share project status changes |
| INT-010 | Citizen Notifications | Notify citizens of changes |
| INT-011 | Feedback Aggregation | Aggregate project feedback |
| INT-012 | Archival | Archive completed projects after one year |

## Integration Principles

- Separate application ownership.
- Separate functional boundaries.
- Secure APIs.
- API versioning.
- Event-based updates where appropriate.
- Central integration monitoring.
- Retry mechanisms.
- Error logging.
- Duplicate event protection.
- Data synchronisation audit.

## Example

A citizen searches for a road project in Vetri Tamil Nadu.

The citizen opens the project details and selects "Share Feedback".

The system redirects the citizen to the corresponding Makkal Arangam submission form with the project ID already populated.

After submission:

1. Makkal Arangam processes the submission.
2. AI moderates and classifies it.
3. The concerned department receives the submission.
4. The department updates the status.
5. The citizen receives a notification.
6. Project-wise feedback becomes available through the integration layer.

---

# CATEGORY 06: DEPARTMENTAL WORKFLOW AND GRIEVANCE MANAGEMENT

**Priority:** Critical  
**Classification:** MANDATORY-GO + RECOMMENDED

## Objective

Ensure departmental ownership, accountability and citizen communication.

## Functional Requirements

| ID | Requirement | Description |
|---|---|---|
| WF-001 | Department Mapping | Identify responsible department |
| WF-002 | Nodal Officer Mapping | Identify responsible officer |
| WF-003 | Submission Assignment | Assign submission |
| WF-004 | Department Queue | Display pending submissions |
| WF-005 | SLA Configuration | Configure response timelines |
| WF-006 | Status Management | Update submission status |
| WF-007 | Action Taken Report | Publish official action report |
| WF-008 | Escalation | Escalate delayed submissions |
| WF-009 | Department Remarks | Record official comments |
| WF-010 | Supporting Evidence | Upload action documents |
| WF-011 | Closure | Close eligible submissions |
| WF-012 | Citizen Notification | Inform citizens |
| WF-013 | Audit Trail | Record all actions |

## Proposed Workflow Statuses

1. Submitted.
2. AI Processing.
3. Awaiting Moderation Review.
4. Approved.
5. Published.
6. Assigned to Department.
7. Under Review.
8. Additional Information Required.
9. Action in Progress.
10. Awaiting Senior Approval.
11. ATR Published.
12. Closed.
13. Reopened.
14. Rejected with Reason.

The final workflow and status transition rules must be approved by Government.

## Nodal Officer Dashboard

Display:

- Total assigned submissions.
- New submissions.
- Pending submissions.
- Submissions approaching SLA.
- SLA-breached submissions.
- Submissions under review.
- ATR pending.
- Closed submissions.
- Escalated submissions.

## SLA Management

The application must support:

- Configurable SLA duration.
- Department-wise SLA.
- Submission-category SLA.
- First-response SLA.
- Resolution SLA.
- Escalation threshold.
- Officer-level workload.
- SLA compliance reporting.

Actual SLA durations must be supplied by the Government.

---

# CATEGORY 07: EXECUTIVE DASHBOARD AND ANALYTICS

**Priority:** High  
**Classification:** MANDATORY-GO + RECOMMENDED

## Objective

Provide government leadership with citizen engagement intelligence.

## Required Dashboard Roles

### Chief Minister's Office

- Statewide citizen engagement.
- Overall citizen sentiment.
- Department performance.
- Project-wise feedback.
- District-wise feedback.
- SLA compliance.
- Major public concerns.
- People's Forum activity.

### Chief Secretary

- Government-wide performance.
- Departmental submission volumes.
- Departmental SLA compliance.
- Escalated submissions.
- Project feedback trends.
- Pending actions.

### Department Secretary

- Department-specific submissions.
- Department performance.
- Project feedback.
- Scheme feedback.
- Nodal Officer performance.
- SLA breaches.

### District Collector

- District-level submissions.
- District projects.
- District scheme feedback.
- Geographic heatmaps.
- Pending departmental actions.

### Nodal Officer

- Assigned submissions.
- Pending tasks.
- SLA countdown.
- Escalations.
- ATR status.

## Analytics Requirements

| ID | Metric |
|---|---|
| AN-001 | Total citizen submissions |
| AN-002 | Submission category distribution |
| AN-003 | Department-wise submissions |
| AN-004 | District-wise submissions |
| AN-005 | Project-wise feedback |
| AN-006 | Scheme-wise feedback |
| AN-007 | Citizen sentiment |
| AN-008 | SLA compliance |
| AN-009 | Resolution rate |
| AN-010 | Pending submissions |
| AN-011 | Escalation volume |
| AN-012 | Citizen participation |
| AN-013 | Signature threshold progress |
| AN-014 | Public service ratings |
| AN-015 | Recurring public concerns |

## Geographic Analytics

Provide:
- State-level heatmap.
- District-level heatmap.
- Project location mapping.
- Complaint concentration.
- Feedback category distribution.

All geographic visualisations must use validated location data.

---

# CATEGORY 08: CONTENT MANAGEMENT SYSTEM

**Priority:** High  
**Classification:** MANDATORY-GO + RECOMMENDED

## Objective

Enable Government departments to maintain official information.

## Functional Requirements

- Central CMS.
- Department CMS.
- Scheme management.
- Project management.
- Asset management.
- Government order publishing.
- Department announcements.
- Bilingual content management.
- Approval workflow.
- Publishing permissions.
- Content version history.
- Document management.
- Archive management.

## Content Approval Workflow

Draft  
↓  
Submitted for Approval  
↓  
Department Review  
↓  
Approved / Rejected  
↓  
Published  
↓  
Updated / Archived

Only authorised officials can publish official Government information.

---

# CATEGORY 09: IDENTITY AND ACCESS MANAGEMENT

**Priority:** Critical  
**Classification:** MANDATORY-GO

## Functional Requirements

| ID | Requirement |
|---|---|
| IAM-001 | Citizen registration |
| IAM-002 | Mobile OTP |
| IAM-003 | TNSSO integration |
| IAM-004 | Aadhaar e-KYC integration |
| IAM-005 | Role-based access control |
| IAM-006 | Secure sessions |
| IAM-007 | Password recovery, where applicable |
| IAM-008 | Multi-factor authentication for privileged users |
| IAM-009 | Account activity history |
| IAM-010 | Account access management |

## Identity Rules

- The platform must support approved citizen authentication methods.
- Guest submission must be discouraged.
- Authentication must be secure.
- Aadhaar integration must follow applicable legal and consent requirements.
- Government administrative accounts must have stronger access controls.
- User access must be auditable.

---

# CATEGORY 10: NOTIFICATIONS AND COMMUNICATION

**Priority:** High  
**Classification:** MANDATORY-GO + RECOMMENDED

## Notification Events

- Successful registration.
- Successful submission.
- Submission assignment.
- Moderation outcome.
- Department status update.
- Additional information request.
- SLA escalation.
- ATR publication.
- Submission closure.
- Project status change.
- People's Forum threshold achievement.

## Channels

- In-app notification.
- SMS.
- Email, if approved.
- Future mobile push notification.

WhatsApp functionality should be treated as a separately confirmed integration requirement.

---

# 7. NON-FUNCTIONAL REQUIREMENTS

# 7.1 Responsive Design

**Classification: RECOMMENDED PRODUCT REQUIREMENT**

The application must be designed using a responsive, mobile-first approach.

The same application should work across:

- Desktop computers.
- Laptops.
- Tablets.
- Android smartphones.
- iPhones.
- Small mobile screens.
- Large mobile screens.

## Responsive Breakpoints

The following are proposed design breakpoints.

| Device | Viewport |
|---|---|
| Small mobile | 320–374 px |
| Standard mobile | 375–767 px |
| Tablet | 768–1023 px |
| Laptop | 1024–1439 px |
| Desktop | 1440–1919 px |
| Large desktop | 1920 px and above |

## Mobile Design Rules

- No horizontal overflow.
- Navigation must adapt to mobile.
- Forms must use mobile-friendly controls.
- Tables must become responsive cards or scrollable data views.
- Dashboards must adapt to smaller screens.
- Charts must remain readable.
- Touch targets should be at least 44 x 44 CSS pixels as a recommended usability standard.
- Search must remain accessible.
- Important citizen actions must not be hidden behind complex menus.
- Tamil text must render correctly across devices.
- Upload controls must support mobile file selection.

## Future Mobile Application

The architecture must allow future Android and iOS applications without rewriting core business logic.

The backend must expose reusable APIs.

Future mobile features may include:
- Mobile authentication.
- Push notifications.
- Camera-based attachments.
- Location sharing with consent.
- Offline draft submissions.
- Submission tracking.
- Mobile-friendly project discovery.

---

# 7.2 Accessibility

**Classification: MANDATORY-GO**

The application must meet the specified Government of India Website Guidelines GIGW 3.0 and WCAG 2.1 AA requirements.

Requirements:

- Keyboard navigation.
- Screen reader compatibility.
- Accessible forms.
- Proper labels.
- Accessible colour contrast.
- Alternative text for images.
- Accessible error messages.
- Visible focus states.
- Logical heading hierarchy.
- Accessible charts and tables.
- Tamil language support.

---

# 7.3 Security

Requirements:

- HTTPS.
- Secure authentication.
- Role-based authorisation.
- Encryption in transit.
- Encryption at rest.
- Secure API authentication.
- Input validation.
- Protection against SQL injection.
- Protection against XSS.
- CSRF protection where applicable.
- Rate limiting.
- Audit logging.
- Secure file uploads.
- Session expiry.
- Privileged account protection.
- Vulnerability assessment.
- Penetration testing.
- Security monitoring.

Security testing must be completed before production launch.

---

# 7.4 Performance and Scalability

The Government Order does not specify numerical performance targets.

The following should be defined during technical design:

- Expected registered citizens.
- Peak concurrent users.
- Daily submission volume.
- Maximum file upload size.
- Search response time.
- API response time.
- Dashboard refresh frequency.
- AI processing time.
- Notification throughput.
- Application availability.
- Disaster recovery targets.

Do not hardcode assumed user volumes or performance commitments before infrastructure assessment.

---

# 7.5 Data Protection and Privacy

The application must:

- Collect only necessary personal information.
- Provide clear privacy notices.
- Record applicable consent.
- Restrict personal information access.
- Protect citizen identity.
- Mask sensitive information in public views.
- Maintain data access logs.
- Define retention periods.
- Support authorised correction and deletion workflows.
- Apply appropriate data protection and government security policies.

---

# 8. APPLICATION SCREEN INVENTORY

The development team must use this inventory as the initial UI/UX scope.

## 8.1 Public Website

1. Homepage.
2. Department Directory.
3. Department Details.
4. Scheme Directory.
5. Scheme Details.
6. Project Directory.
7. Project Details.
8. Asset Directory.
9. Government Services.
10. Government Orders.
11. Unified Search.
12. Search Results.
13. Public Feedback.
14. Public Discussion.
15. About Us.
16. Help Centre.
17. Accessibility.
18. Privacy Policy.
19. Terms and Conditions.

## 8.2 Citizen Application

1. Citizen Registration.
2. Login.
3. OTP Verification.
4. Citizen Profile.
5. Citizen Dashboard.
6. Submit Idea.
7. Submit Public Demand.
8. Submit Complaint.
9. Submit Scheme Feedback.
10. Submit Project Feedback.
11. Submit Service Feedback.
12. People's Forum.
13. Create People's Forum Request.
14. Signature Collection.
15. Signature Progress.
16. My Submissions.
17. Submission Details.
18. Submission Timeline.
19. Action Taken Report.
20. Notifications.
21. Account Settings.

## 8.3 Department Application

1. Department Dashboard.
2. Submission Inbox.
3. Submission Details.
4. Assigned Tasks.
5. Nodal Officer Management.
6. Department Project Management.
7. Scheme Management.
8. Feedback Management.
9. SLA Monitoring.
10. Escalation Management.
11. Action Taken Report Editor.
12. Department Reports.
13. Department Analytics.

## 8.4 Executive Application

1. Executive Dashboard.
2. Statewide Analytics.
3. Department Performance.
4. District Performance.
5. Project Feedback Analytics.
6. Scheme Feedback Analytics.
7. Citizen Sentiment.
8. SLA Compliance.
9. People's Forum Analytics.
10. Geographic Heatmaps.
11. Escalation Monitoring.
12. Government Performance Reports.

## 8.5 Administration Application

1. Super Admin Dashboard.
2. User Management.
3. Role Management.
4. Department Management.
5. District Management.
6. Nodal Officer Management.
7. AI Moderation Configuration.
8. Workflow Configuration.
9. SLA Configuration.
10. Integration Management.
11. Notification Configuration.
12. Content Approval.
13. Audit Logs.
14. System Monitoring.
15. Application Configuration.

---

# 9. DATA MODEL AND CORE ENTITIES

The system should support the following core entities.

| Entity | Purpose |
|---|---|
| User | Citizen and government user accounts |
| CitizenProfile | Citizen profile information |
| Department | Government department |
| District | District master |
| GovernmentProject | Government project |
| GovernmentScheme | Government scheme |
| GovernmentAsset | Government asset |
| Submission | Citizen submission |
| SubmissionCategory | Submission classification |
| SubmissionAttachment | Supporting documents |
| SubmissionComment | Public and official comments |
| SubmissionStatusHistory | Status history |
| DepartmentAssignment | Departmental assignment |
| NodalOfficer | Responsible official |
| ActionTakenReport | Official response |
| SLAConfiguration | Response and resolution rules |
| Escalation | Escalation history |
| ForumRequest | People's Forum request |
| Signature | Citizen endorsement |
| ModerationResult | AI moderation decision |
| Notification | Communication records |
| AuditLog | System activity records |
| ContentPage | CMS content |
| IntegrationEvent | Cross-platform synchronisation |
| FeedbackRating | Public service feedback |

## Data Design Rules

- Every important entity must have a unique identifier.
- Every project must have a responsible department.
- Every submission must have a unique tracking ID.
- All status changes must be recorded.
- Departmental ownership must be traceable.
- Signature records must be protected against duplication.
- AI decisions must be stored with model and decision metadata.
- Public data and restricted data must be logically separated.

---

# 10. INTEGRATION REQUIREMENTS

| System | Integration Purpose |
|---|---|
| TNSSO | Citizen identity and authentication |
| Aadhaar e-KYC | Authorised electronic identity verification |
| SMS Gateway | OTP and citizen notifications |
| Vetri Tamil Nadu | Project, scheme and asset information |
| Makkal Arangam | Citizen submissions and feedback |
| Departmental Systems | Government information feeds |
| AI Services | Moderation, NLP and classification |
| Cloud Infrastructure | Hosting and storage |
| Search Engine | Unified discovery |
| Analytics Platform | Executive reporting |

## API Requirements

The platform must support:

- REST APIs.
- Secure authentication.
- API versioning.
- Request validation.
- Response standardisation.
- Pagination.
- Error handling.
- Rate limiting.
- Audit logging.
- Integration monitoring.

API specifications must be documented before departmental integration begins.

---

# 11. BUSINESS RULES

| ID | Business Rule |
|---|---|
| BR-001 | Vetri Tamil Nadu and Makkal Arangam must remain independently developed and maintained. |
| BR-002 | Both applications must communicate through a common linking layer. |
| BR-003 | Citizens must be able to associate submissions with relevant projects, schemes and assets. |
| BR-004 | Submissions must pass through AI/NLP-based content moderation and profanity filtering before public indexing. |
| BR-005 | Eligible submissions must be automatically routed to the concerned departmental Nodal Officer. |
| BR-006 | An SLA-driven Action Taken Report must be published back to the citizen. |
| BR-007 | Requests with 10,000 endorsed signatures qualify for Government consideration under the stated mechanism. |
| BR-008 | Requests supported by five lakh people qualify for consideration under the dedicated Legislative Assembly discussion mechanism. |
| BR-009 | Project status changes must be communicated to affected citizens. |
| BR-010 | Completed projects must move to archive mode after one year. |
| BR-011 | Departmental data ownership must remain with the respective departments. |
| BR-012 | Both platforms must support Tamil and English. |
| BR-013 | AI must not independently issue official Government decisions. |
| BR-014 | All privileged administrative activities must be auditable. |
| BR-015 | Public visibility must not expose restricted citizen information. |

---

# 12. UAT AND ACCEPTANCE CRITERIA

The following scenarios must be covered before production approval.

| Test ID | Scenario | Expected Result |
|---|---|---|
| UAT-001 | Open Government homepage | Homepage loads correctly |
| UAT-002 | Search for a department | Relevant department is displayed |
| UAT-003 | Search for a project | Relevant project is displayed |
| UAT-004 | Open project details | Project information is displayed |
| UAT-005 | Citizen registration | Registration succeeds |
| UAT-006 | Citizen authentication | Approved authentication succeeds |
| UAT-007 | Submit Tamil complaint | Tamil content is processed |
| UAT-008 | Submit English complaint | English content is processed |
| UAT-009 | Submit inappropriate content | Moderation rules are applied |
| UAT-010 | Submit project feedback | Feedback is linked to the project |
| UAT-011 | AI department classification | Department recommendation is generated |
| UAT-012 | Department assignment | Nodal Officer receives submission |
| UAT-013 | Official updates status | Status history is maintained |
| UAT-014 | Publish ATR | Citizen can view official response |
| UAT-015 | Signature threshold reached | Appropriate workflow is triggered |
| UAT-016 | Executive dashboard | Authorised analytics are displayed |
| UAT-017 | Project completed | One-year archival rule is applied |
| UAT-018 | Mobile interface | All screens are responsive |
| UAT-019 | Accessibility testing | GIGW 3.0 and WCAG 2.1 AA requirements are verified |
| UAT-020 | Security testing | Required security audit and VAPT are completed |

---

# 13. IMPLEMENTATION ROADMAP

The Government Order defines the following implementation timelines.

## Phase I: Within 100 Days of Sanction

Deliverables:

- Requirement gathering.
- Analysis.
- Functional requirement sign-off.
- Vendor selection.
- System architecture.
- Vetri Tamil Nadu and Makkal Arangam API contract.
- UI/UX prototype.
- Bilingual content framework.
- Government website template.
- Revamped Government website launch.

## Phase II: Within 200 Days of Sanction

Deliverables:

- Government project directory.
- Government scheme directory.
- Asset mapping.
- Makkal Arangam engagement modules.
- People's Forum workflow.
- Signature escalation workflow.
- Common integration layer.
- Security audit.
- VAPT.
- GIGW 3.0 compliance.
- WCAG 2.1 AA compliance.
- UAT.
- Department website rollout.

## Phase III: Within 300 Days of Sanction

Deliverables:

- Public launch of integrated platforms.
- Continuous operations.
- Departmental onboarding.
- Legislative Assembly Secretariat workflow onboarding.
- Five-lakh signature mechanism implementation.

## Phase IV: Five-Year Operations and Maintenance

Deliverables:

- Application maintenance.
- Security updates.
- Cloud operations.
- AI token management.
- Feature enhancements.
- Government content updates.
- Departmental support.

---

# 14. FINANCIAL AND COMMERCIAL REQUIREMENTS

The Government Order provides the following financial estimates:

| Component | Amount |
|---|---:|
| Requirement gathering, analysis, design, development, integration, testing, pilot rollout, Go-Live and one-year O&M | ₹95,00,000 |
| Cloud hosting and SMS transaction charges for first operational year | ₹60,00,000 |
| IT Security Audit / VAPT | ₹5,00,000 |
| SSL Certificates | ₹3,000 |
| Miscellaneous overheads | ₹16,00,300 |
| Subtotal | ₹1,76,03,300 |
| GST | ₹31,68,594 |
| Grand Total | ₹2,07,71,894 |

The GO also provides for ₹1.20 crore per annum towards operations, maintenance, AI token costs and cloud hosting charges beginning FY 2027–28.

## Financial Clarifications

The document refers to both a ₹2 crore administrative sanction and a detailed grand total of ₹2,07,71,894.

The project owner must clarify:

- Approved contractual amount.
- GST treatment.
- Annual O&M scope.
- AI token allocation.
- Cloud infrastructure costs.
- SMS and WhatsApp usage charges.
- Department-specific integration costs.
- Additional API development costs.

---

# 15. CRITICAL OPEN QUESTIONS

The following questions must be resolved before final FRD and technical architecture sign-off.

| ID | Question | Responsible Stakeholder |
|---|---|---|
| Q-001 | What are the official citizen identity verification rules? | Project Owner |
| Q-002 | What signature verification method is legally acceptable? | Project Owner / Legal |
| Q-003 | What are the department-wise SLA durations? | Departments |
| Q-004 | What is the escalation hierarchy? | Public Department |
| Q-005 | What are the official project data sources? | Departments |
| Q-006 | What AI models and providers are approved? | TNAIM |
| Q-007 | What are the AI moderation accuracy targets? | TNAIM |
| Q-008 | Who approves disputed moderation decisions? | Project Owner |
| Q-009 | What citizen information can be publicly indexed? | Data Fiduciary |
| Q-010 | What are the official API standards? | TNeGA |
| Q-011 | What are the data retention rules? | Data Fiduciary |
| Q-012 | What are the expected concurrent user volumes? | TNeGA |
| Q-013 | What are the uptime and disaster recovery targets? | TNeGA |
| Q-014 | What are the departmental onboarding milestones? | Project Steering Committee |
| Q-015 | What is the approved financial ceiling? | Project Owner / Finance |
| Q-016 | Which mobile application features are required in the initial release? | Project Steering Committee |

---

# 16. RECOMMENDED DEVELOPMENT PRINCIPLES

The following principles must guide application development.

1. Build a modular application.
2. Keep Vetri Tamil Nadu and Makkal Arangam logically independent.
3. Use a shared integration layer.
4. Implement API-first backend architecture.
5. Design mobile-first and responsive interfaces.
6. Support Tamil and English throughout the application.
7. Separate public and administrative experiences.
8. Use role-based access control.
9. Make workflows configurable.
10. Make AI services provider-independent.
11. Maintain complete audit history.
12. Do not hardcode departments, districts, schemes or project lists.
13. Use master data management.
14. Separate demonstration data from verified government data.
15. Do not fabricate Government information.
16. Ensure that all official Government responses are authored or approved by authorised officials.
17. Build the backend for future Android and iOS applications.
18. Follow accessibility and security requirements from the beginning.

---

# 17. FINAL PROJECT SUCCESS CRITERIA

The platform will be considered functionally successful when:

- Citizens can discover Government schemes and projects.
- Citizens can submit ideas, demands and grievances.
- Citizens can associate feedback with specific projects.
- Tamil and English submissions are supported.
- AI-based moderation and classification operate reliably.
- Eligible submissions reach the concerned Nodal Officers.
- Officials can update submissions and publish ATRs.
- Citizens can track submission progress.
- People's Forum signature thresholds are supported.
- Executive dashboards provide government-wide intelligence.
- Departmental content can be maintained by authorised officials.
- Both platforms exchange information through the common integration layer.
- The application meets approved accessibility and security criteria.
- All public-facing screens work across mobile, tablet and desktop.

---

# 18. ANTIGRAVITY DEVELOPMENT HANDOVER

This BRD is the baseline business specification.

The development team must not interpret this document as permission to fabricate missing Government information or implement unapproved Government workflows.

The next implementation documents should be:

1. Functional Requirements Document (FRD).
2. Software Requirements Specification (SRS).
3. Solution Architecture Document.
4. UI/UX Design Specification.
5. API Contract Specification.
6. Database Design Document.
7. Test Plan and UAT Specification.
8. Deployment and Operations Plan.

**END OF BUSINESS REQUIREMENTS DOCUMENT**

**Reference:** G.O. (Ms) No. 31, dated 24.11.2026.  
**Project:** Vetri Tamil Nadu Website and Makkal Arangam.