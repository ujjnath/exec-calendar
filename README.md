# Executive PTO & Travel Calendar
### myKaarma Leadership Visibility Dashboard

A full-stack application for tracking executive PTO, travel, and out-of-office schedules — with AI-powered natural language queries and automated email digests.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18 + Vite, FullCalendar, myKaarma Design System |
| **API Gateway / AI** | Python 3.12 + FastAPI + Claude Sonnet 4.5 |
| **Core Backend** | Spring Boot 3.2 (Java 21) + Spring Security |
| **Database** | PostgreSQL (local) → GCP Cloud SQL MySQL |
| **Calendar Source** | Google Calendar API (service account + domain-wide delegation) |
| **Auth** | Google SSO (OAuth 2.0) restricted to @mykaarma.com |
| **Email** | Gmail/Google Workspace SMTP + Thymeleaf HTML templates |
| **Containers** | Docker + Docker Compose |
| **CI** | GitHub Actions |

---

## Quick Start

### Prerequisites
- Docker Desktop
- Google Cloud project (see setup below)
- Anthropic API key (Claude Sonnet 4.5)
- Google service account JSON key

### 1. Clone & Configure

```bash
git clone https://github.com/mykaarma/exec-calendar.git
cd exec-calendar
cp .env.example .env
# Edit .env with your credentials
```

### 2. Set Up Google Cloud

1. Create a project at [console.cloud.google.com](https://console.cloud.google.com)
2. Enable **Google Calendar API** and **Google People API**
3. Create a **Service Account** and download JSON key → save as `secrets/service-account-key.json`
4. In **Google Workspace Admin** → Security → API Controls → Domain-wide Delegation:
   - Add your service account client ID
   - Scope: `https://www.googleapis.com/auth/calendar.readonly`
5. Create **OAuth 2.0 Client ID** (Web Application type):
   - Authorized redirect URI: `http://localhost:8080/login/oauth2/code/google`
   - Copy Client ID and Secret → `.env`

### 3. Configure Gmail SMTP

Generate a **Google App Password** (not your regular password):
- Google Account → Security → 2-Step Verification → App Passwords
- Add to `.env` as `MAIL_PASSWORD`

### 4. Run with Docker Compose

```bash
docker-compose up -d
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Spring Boot API | http://localhost:8080 |
| Python Agent | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8080/swagger-ui.html |
| Python Docs | http://localhost:8000/docs |

### 5. First Login

1. Navigate to http://localhost:3000
2. Click **Sign in with Google** using your `@mykaarma.com` account
3. `ujj.nath@mykaarma.com` automatically gets ADMIN role
4. The 8 seeded executives will appear in the sidebar
5. Click **🔄 Sync** to pull their calendar events

---

## Project Structure

```
exec-calendar/
├── frontend/            React + Vite dashboard
├── backend-spring/      Spring Boot API (port 8080)
├── backend-python/      FastAPI AI agent + calendar sync (port 8000)
├── db/                  SQL migrations (Flyway)
├── secrets/             Place service-account-key.json here (gitignored)
├── docker-compose.yml
└── .env.example
```

---

## Seeded Executives

| Name | Email |
|---|---|
| Jeff Ranalli | Jeff.Ranalli@myKaarma.com |
| Gaurav Sharma | gaurav.sharma@mykaarma.com |
| Mark Bures | mark.bures@mykaarma.com |
| Kiran Udeshi | Kiran.Udeshi@mykaarma.com |
| Animesh Pathak | Animesh.Pathak@mykaarma.com |
| Mike Sailor | Mike.Sailor@mykaarma.com |
| Mike Reeves | Mike.Reeves@mykaarma.com |
| Garrett Jockel | Garrett.Jockel@mykaarma.com |

---

## Event Classification

Events are pulled from each executive's Google Calendar and classified by **semantic title matching**:

| Type | Keywords |
|---|---|
| 🟠 PTO | pto, vacation, time off, annual leave, day off, personal day… |
| 🔴 OOO | out of office, ooo, away, unavailable, do not disturb… |
| ✈️ Travel | travel, trip, flight, conference, summit, offsite, visiting… |
| 🟡 Holiday | holiday, company holiday, thanksgiving, christmas… |

Events not matching any keyword are silently ignored.

---

## Migrating to GCP Cloud SQL (MySQL)

1. Provision a Cloud SQL MySQL instance on GCP
2. Update `.env`:
   ```
   SPRING_DATASOURCE_URL=jdbc:mysql:///<DB_NAME>?cloudSqlInstance=PROJECT:REGION:INSTANCE&socketFactory=com.google.cloud.sql.mysql.SocketFactory
   ```
3. Start Spring Boot with `--spring.profiles.active=cloud`
4. Flyway will automatically run migrations on the new database

---

## Daily Email Digest

Sent at **7:00 AM Mon–Fri** to all active subscribers. Covers next **8 weeks** in a week-by-week grid:

- 🟠 PTO · 🔴 OOO · ✈️ Travel · 🟡 Holiday · ✅ Available
- One-click unsubscribe link in footer
- Manage recipients at `/settings/subscriptions`

---

## AI Agent

Ask natural language questions via the **🤖 Ask AI** button on the dashboard:

> *"Who is out next week?"*  
> *"Is Kiran available April 15-18?"*  
> *"Which executives are traveling in May?"*

Powered by **Claude Sonnet 4.5** (Anthropic).

---

## License

Proprietary — myKaarma internal use only.
