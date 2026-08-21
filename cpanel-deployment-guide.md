# cPanel Deployment Guide: Hysys Node.js Backend & CMS

This guide details how to deploy and configure the **Hysys Technologies Production Backend API & CMS** on any cPanel hosting account.

---

## 1. Prerequisites on cPanel
1. **cPanel Access** with **Setup Node.js App** (CloudLinux / Phusion Passenger) or SSH terminal access.
2. **MySQL Database Access** (phpMyAdmin / MySQL Databases).
3. **Node.js version 18.x or 20.x+** enabled in cPanel.

---

## 2. Step-by-Step Deployment Instructions

### Step 1: Upload the Project Files
1. Open **cPanel File Manager**.
2. Create a folder in your home directory (e.g. `/home/username/hysys-backend` or inside `public_html/api` if deploying as a sub-path).
3. Upload and extract the project zip (ensure `server.js`, `package.json`, `routes/`, `middleware/`, `database/`, `services/`, `public/` are in the folder).

### Step 2: Create MySQL Database & User
1. Navigate to **cPanel > MySQL Databases Wizard**.
2. Create a database: e.g. `cpaneluser_hysys_db`.
3. Create a user: e.g. `cpaneluser_hysys_admin` with a strong password.
4. Assign the user to the database and grant **ALL PRIVILEGES**.

### Step 3: Configure Node.js Application in cPanel
1. Navigate to **cPanel > Software > Setup Node.js App**.
2. Click **Create Application**:
   - **Node.js version**: Select `20.x` or `18.x`.
   - **Application mode**: `Production`.
   - **Application root**: `hysys-backend` (path to your project folder).
   - **Application URL**: `api.yourdomain.com` or `yourdomain.com/api` (or main domain).
   - **Application startup file**: `server.js`.
3. Click **Create**.

### Step 4: Configure Environment Variables
In the **Setup Node.js App** management screen, scroll down to the **Environment variables** section and add:

| Key | Value | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Enables production caching & logging |
| `DB_CLIENT` | `mysql` | Uses MySQL database pool |
| `DB_HOST` | `localhost` or `127.0.0.1` | Local MySQL server |
| `DB_PORT` | `3306` | MySQL Port |
| `DB_NAME` | `cpaneluser_hysys_db` | Your created database name |
| `DB_USER` | `cpaneluser_hysys_admin` | Database username |
| `DB_PASSWORD` | `YourDatabasePassword` | Database user password |
| `JWT_SECRET` | `GenerateAStrong64CharRandomSecretKey` | JWT Signing Key |
| `ALLOWED_ORIGINS` | `https://your-react-site.com,https://www.your-react-site.com` | Allowed CORS origins |
| `SMTP_ENABLED` | `true` | Enable email notifications |
| `SMTP_HOST` | `mail.yourdomain.com` | cPanel Webmail SMTP Host |
| `SMTP_PORT` | `465` | SSL SMTP Port |
| `SMTP_SECURE` | `true` | Use SSL encryption |
| `SMTP_USER` | `no-reply@yourdomain.com` | cPanel email account |
| `SMTP_PASS` | `YourEmailPassword` | cPanel email password |
| `HR_NOTIFICATION_EMAIL` | `careers@yourdomain.com` | Receives new resumes |
| `INQUIRIES_NOTIFICATION_EMAIL` | `info@yourdomain.com` | Receives client leads |

### Step 5: Install Dependencies & Run Database Migration
1. In the **Setup Node.js App** page, click the **Run NPM Install** button.
2. Alternatively, copy the `source /home/username/nodevenv/...` command displayed at the top of the cPanel Node.js page, open **cPanel Terminal**, paste it, and run:
   ```bash
   npm install --production
   npm run migrate
   ```
3. *Note:* The backend automatically creates and seeds missing tables upon initial server start if `schema.sql` hasn't been executed manually.

### Step 6: Restart Application
Click **Restart** in the cPanel Node.js interface.

---

## 3. Verifying the Deployment

1. **Health Check**: Open `https://api.yourdomain.com/api/health` in your browser.
   - Expected response: `{"success": true, "message": "Hysys Backend API is operating normally.", "data": {"status": "healthy", "database": "mysql"}}`
2. **Admin CMS**: Open `https://api.yourdomain.com/admin`
   - Default Administrator Credentials:
     - **Username**: `admin`
     - **Password**: `Admin@123456`
   - *Important:* Change the administrator password immediately via the key icon in the bottom-left sidebar.

---

## 4. Frontend Integration Endpoints

| Frontend Feature | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Job Postings** | `GET` | `/api/careers/jobs` | Fetch active careers list |
| **Job Details** | `GET` | `/api/careers/jobs/:id` | Fetch specific job requirements |
| **Career Apply (Resume)** | `POST` | `/api/Careers` or `/api/careers/apply` | Multipart upload with `Resume` file |
| **Insights Articles** | `GET` | `/api/insights` | Fetch published articles list |
| **Article Details** | `GET` | `/api/insights/:slug` | Fetch single article by slug |
| **Services** | `GET` | `/api/services` | Fetch all services & specs |
| **Testimonials** | `GET` | `/api/testimonials` | Fetch client feedback |
| **Contact Inquiries** | `POST` | `/api/inquiries` | Post contact form submission |
| **Site Settings** | `GET` | `/api/settings` | Global variables & metrics |
