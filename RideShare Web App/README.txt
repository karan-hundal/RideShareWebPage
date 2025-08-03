RideShare Web App
=================

This project is a Ride Sharing Web Application built using:
- Backend: Node.js (Express)
- Frontend: React
- Database: MySQL

---

SETUP INSTRUCTIONS
==================

1. **MySQL Database Setup**
   - Make sure MySQL server is running on your machine.
   - This project uses a MySQL database.  
   - Go to the `RideShare` folder and locate the file `schema.sql`.  
   - Run `schema.sql` in your MySQL server. This will:
     - Create the required database.
     - Create all necessary tables.
     - Insert sample data for testing.

---

2. **Running the Backend**
   - Open Command Prompt (CMD).
   - Navigate to the backend folder:
     ```
     cd RideShare\backend
     ```
   - Install dependencies:
     ```
     npm install
     ```
   - Start the backend server:
     ```
     npm run dev
     ```
   - The backend will run on `http://localhost:5000`.

---

3. **Running the Frontend**
   - Open another Command Prompt.
   - Navigate to the frontend folder:
     ```
     cd RideShare\frontend
     ```
   - Install dependencies:
     ```
     npm install
     ```
   - Start the React development server:
     ```
     npm start
     ```
   - The frontend will run on `http://localhost:3000`.

---

4. **Sample User Accounts for Testing**

**Passengers:**
- Email: `demo@user1.com` | Password: `password`
- Email: `demo@user4.com` | Password: `password`
- Email: `demo@user5.com` | Password: `password`

**Drivers:**
- Email: `demo@user1.com` | Password: `password`
- Email: `demo@user2.com` | Password: `password`
- Email: `demo@user3.com` | Password: `password`

---

5. **Notes**
   - Ensure that your MySQL credentials in `backend/.env` match your local MySQL setup.
   - `schema.sql` must be executed at least once to set up the database and load sample data.

Enjoy using the RideShare Web App!
