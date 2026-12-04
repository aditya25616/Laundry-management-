# Hostel Laundry Management System

A web-based **Hostel Laundry Management System** built to make hostel laundry operations transparent, organized, and accountable.

The application connects students, laundry staff, and administrators through a centralized platform where laundry requests can be submitted, verified, processed, tracked, and collected.

**Live Website:** https://laundry-management-gilt.vercel.app/

---

## 1. Project Overview

Managing laundry manually in hostels can create problems such as:

- Difficulty tracking laundry status.
- Missing or incorrectly identified clothes.
- Lack of accountability during processing.
- Students not knowing when laundry is ready.
- No structured process for reporting laundry issues.
- Difficulty managing multiple laundry batches.

This project provides a digital solution to these problems through a structured laundry management workflow.

### Core Principle

**Visibility → Verification → Accountability → Dispute Resolution**

---

## 2. Laundry Workflow

```text
Student Submits Laundry
          ↓
     Tag Generated
          ↓
      Tag Verified
          ↓
   Added to Batch
          ↓
      Processing
          ↓
     Quality Check
          ↓
   Ready for Pickup
          ↓
  Student Notified
          ↓
   Pickup Verified
          ↓
       Completed
```

---

## 3. User Roles

### Student

- Register and log in.
- Submit laundry requests.
- Add laundry items and quantities.
- View laundry history.
- Track laundry status.
- Receive notifications.
- Confirm laundry pickup.
- Raise disputes for laundry-related problems.
- Track dispute status.

### Staff

- View laundry requests.
- Verify laundry tags.
- Manage laundry processing.
- Create and manage laundry batches.
- Update batch status.
- Perform quality checks.
- Mark laundry as ready for pickup.
- Verify pickup.
- Review and handle student disputes.

### Admin

- Access the administration dashboard.
- Create staff accounts.
- View laundry requests.
- Monitor laundry batches.
- Track laundry operations.
- Manage disputes.
- Monitor system activity.

---

## 4. Main Features

### Authentication and Authorization

- User registration and login.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Role-based access control.
- Separate access for Student, Staff, and Admin.

### Laundry Management

- Submit laundry requests.
- Generate unique laundry tags.
- Verify laundry tags.
- Track laundry processing status.
- Maintain laundry status history.
- Record expected completion dates.
- Record pickup information.
- Confirm laundry pickup.

### Batch Management

Laundry requests can be organized into batches for easier processing.

Batch statuses:

- Created
- Processing
- Quality Check
- Ready for Pickup
- Completed

### Notification Management

Notifications keep users informed about important laundry events, including:

- Tag verification.
- Batch assignment.
- Processing updates.
- Quality checks.
- Laundry ready for pickup.
- Pickup confirmation.
- Laundry completion.
- Dispute updates.

### Dispute Management

Students can report:

- Missing items.
- Damaged items.
- Wrong items.
- Incorrect quantities.
- Other laundry-related issues.

Dispute statuses:

- Open
- Under Review
- Resolved
- Rejected

Staff and administrators can review and update disputes.

---

## 5. Technology Stack

| Technology | Version / Purpose |
|---|---|
| Next.js | 16.4.6 |
| React | 19.3.0 |
| JavaScript | Application language |
| Tailwind CSS | 4.3.3 |
| Node.js | Backend runtime |
| MongoDB | Database |
| Mongoose | 9.12.3 |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Vercel | Deployment |
| Git and GitHub | Version control |

### Architecture

- Next.js App Router.
- Next.js Route Handlers for backend APIs.
- MongoDB database integration using Mongoose.
- Role-based application access.

---

## 6. Project Structure

```text
laundry-management/
│
├── src/
│   │
│   ├── app/
│   │   ├── admin/
│   │   │   └── page.js
│   │   │
│   │   ├── api/
│   │   │   ├── admin/
│   │   │   │   └── staff/
│   │   │   │       └── route.js
│   │   │   │
│   │   │   ├── auth/
│   │   │   │   └── route.js
│   │   │   │
│   │   │   ├── batches/
│   │   │   │   ├── route.js
│   │   │   │   └── status/
│   │   │   │       └── route.js
│   │   │   │
│   │   │   ├── disputes/
│   │   │   │   └── route.js
│   │   │   │
│   │   │   ├── laundry/
│   │   │   │   ├── route.js
│   │   │   │   ├── pickup/
│   │   │   │   │   └── route.js
│   │   │   │   ├── status/
│   │   │   │   │   └── route.js
│   │   │   │   └── verify-tag/
│   │   │   │       └── route.js
│   │   │   │
│   │   │   ├── notifications/
│   │   │   │   └── route.js
│   │   │   │
│   │   │   └── test-db/
│   │   │       └── route.js
│   │   │
│   │   ├── auth/
│   │   │   └── page.js
│   │   │
│   │   ├── batches/
│   │   │   └── page.js
│   │   │
│   │   ├── dashboard/
│   │   │   └── page.js
│   │   │
│   │   ├── disputes/
│   │   │   └── page.js
│   │   │
│   │   ├── laundry/
│   │   │   └── page.js
│   │   │
│   │   ├── laundry-requests/
│   │   │   └── page.js
│   │   │
│   │   ├── notifications/
│   │   │   └── page.js
│   │   │
│   │   ├── staff/
│   │   │   └── page.js
│   │   │
│   │   ├── globals.css
│   │   ├── layout.js
│   │   └── page.js
│   │
│   ├── components/
│   │   └── Navbar.js
│   │
│   ├── lib/
│   │   ├── auth.js
│   │   ├── db.js
│   │   ├── notifications.js
│   │   └── roleAccess.js
│   │
│   └── models/
│       ├── User.js
│       ├── Batch.js
│       ├── Laundry.js
│       ├── Dispute.js
│       └── Notification.js
│
├── scripts/
│   └── create-admin.js
│
├── public/
├── .env.local
├── .gitignore
├── AGENTS.md
├── package.json
└── README.md
```

---

## 7. Database Models

The application uses five main MongoDB models.

### User

Stores user information, including name, email, password, and role.

### Laundry

Stores laundry requests, items, quantities, tags, batch references, current status, pickup information, and status history.

### Batch

Stores batch numbers, laundry counts, processing status, timestamps, and remarks.

### Dispute

Stores dispute type, description, related laundry, student, resolution status, and handling information.

### Notification

Stores notification messages, related users, laundry or dispute references, and read status.

---

## 8. API Endpoints

The backend is implemented using Next.js Route Handlers.

| Endpoint | HTTP Method | Purpose |
|---|---|---|
| `/api/auth` | POST | Login and registration |
| `/api/admin/staff` | POST | Create staff accounts |
| `/api/batches` | GET, POST | Fetch and create batches |
| `/api/batches/status` | PATCH | Update batch status |
| `/api/disputes` | GET, POST, PATCH | Fetch, create, and update disputes |
| `/api/laundry` | GET, POST | Fetch and submit laundry |
| `/api/laundry/pickup` | PATCH | Confirm laundry pickup |
| `/api/laundry/status` | PATCH | Update laundry status |
| `/api/laundry/verify-tag` | PATCH | Verify laundry tags |
| `/api/notifications` | GET, PATCH | Fetch and mark notifications as read |
| `/api/test-db` | GET | Test database connectivity |

---

## 9. Authentication Flow

```text
User Login / Registration
          ↓
Credential Validation
          ↓
Password Verification
          ↓
JWT Generation
          ↓
Authenticated API Request
          ↓
JWT Verification
          ↓
User Authentication
          ↓
Role-Based Authorization
          ↓
Access Granted / Denied
```

---

## 10. Installation and Setup

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account or accessible MongoDB database
- Git

### Step 1: Clone Repository

```bash
git clone <your-github-repository-url>
cd laundry-management
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env.local` file in the project root.

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_jwt_secret
```

Replace the placeholder values with your own credentials.

**Important:** Never upload `.env.local` or expose database credentials and JWT secrets on GitHub.

### Step 4: Start Development Server

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

---

## 11. Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint checks |

---

## 12. Deployment

The application is deployed using Vercel and connected to GitHub.

**Live Website:** https://laundry-management-gilt.vercel.app/

Deployment workflow:

```text
Local Development
       ↓
Git
       ↓
GitHub Repository
       ↓
Vercel Deployment
       ↓
Live Application
```

Production environment variables must be configured in Vercel.

---

## 13. Role-Based Navigation

### Student

- Home
- My Laundry
- Notifications
- Disputes

### Staff

- Home
- Laundry Requests
- Batches
- Notifications
- Disputes

### Admin

- Home
- Admin Panel
- Laundry Requests
- Batches
- Notifications
- Disputes

The Staff and Admin laundry request interface is available at `/laundry-requests`.

---

## 14. Responsive Design

The application uses responsive Tailwind CSS layouts to support:

- Desktop
- Laptop
- Tablet
- Mobile devices

---

## 15. Project Objectives

1. Improve visibility of laundry processing.
2. Verify laundry tags and processing stages.
3. Maintain accountability through status history.
4. Notify students about important laundry updates.
5. Provide structured dispute reporting and resolution.
6. Simplify laundry operations for hostel staff and administrators.

---

## 16. Future Enhancements

Potential improvements include:

- QR code-based laundry tag scanning.
- Email and SMS notifications.
- Advanced analytics and reports.
- Laundry processing statistics.
- Search and filtering improvements.
- Automated batch management.
- Detailed activity audit logs.

---

## 17. Author

**Aditya Kumar**

B.Tech – Computer Science

Project: Hostel Laundry Management System

---

## License

Developed as an academic and portfolio project.
