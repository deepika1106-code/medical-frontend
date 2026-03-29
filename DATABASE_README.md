# Medical Bill Transparency App - Database Setup

## Backend with SQLite Database

The backend now uses **SQLite** as the database instead of in-memory storage. SQLite is a lightweight, file-based database that doesn't require a separate server process.

### Database File
- **File**: `medical-bills.db` (created automatically in the project root)
- **Table**: `bills` with the following schema:
  - `id` (INTEGER PRIMARY KEY)
  - `patientName` (TEXT)
  - `hospitalName` (TEXT)
  - `treatment` (TEXT)
  - `amount` (REAL)
  - `date` (TEXT)
  - `description` (TEXT)
  - `status` (TEXT)
  - `createdAt` (DATETIME)
  - `updatedAt` (DATETIME)

### Sample Data
The database is pre-populated with 2 sample bills:
1. John Doe - City Hospital - Surgery - ₹50,000 - Paid
2. Jane Smith - Metro Medical - Consultation - ₹2,500 - Pending

### API Endpoints
All endpoints work with persistent database storage:

- `GET /api/bills` - Retrieve all bills
- `POST /api/bills` - Add new bill
- `POST /api/bills/upload` - Upload bill document
- `POST /api/predict` - Predict bill amount
- `POST /api/chat` - Chat with AI assistant

### Running the Application

1. **Backend**: `node server.js`
2. **Frontend**: `npm start` (in another terminal)

The database file will persist data between server restarts.

### Upgrading to Production Database

For production, you can easily switch to:
- **PostgreSQL**: Replace `better-sqlite3` with `pg`
- **MySQL**: Replace with `mysql2`
- **MongoDB**: Replace with `mongoose`

The API layer remains the same - only the database queries change.