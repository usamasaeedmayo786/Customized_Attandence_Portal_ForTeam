# Employee Attendance Management System

A comprehensive web-based attendance tracking system with admin mode, encryption, and task tracking for managing employee check-in/check-out times and calculating salary deductions at month-end.

## 🆕 New Features

### 🔐 Admin Mode
- **PIN-based authentication** for owner-only access
- **Separate views**: Admin sees everything, employees see only their own data
- **Secure access**: Admin PIN is never stored, only kept in memory during session
- **Easy logout**: One-click logout to return to employee view

### 🔒 Data Encryption
- **Encrypted storage**: Sensitive salary and deduction data is encrypted using Web Crypto API (AES-GCM)
- **Privacy protection**: Even if someone accesses browser storage, they cannot read encrypted fields without the admin PIN
- **Automatic encryption/decryption**: Data is encrypted when saved and decrypted when admin logs in

### 📝 Task Summary on Checkout
- **Mandatory task entry**: Employees must enter work summary before checking out
- **Task tracking**: All tasks are saved with attendance records
- **Admin visibility**: Admins can view all employee tasks in attendance history
- **Task viewer**: Click to view full task details in a modal

### 💾 Data Export
- **JSON export**: Export all data (decrypted) as JSON backup
- **CSV export**: Export attendance records as CSV for spreadsheet analysis
- **Automatic decryption**: Exported data includes decrypted salary information

## Features

### 👥 Employee Management (Admin Only)
- Add employees with their details (Name, ID, Monthly Salary, Work Hours, Expected Check-in Time)
- View all employees in a card-based layout
- Delete employees when needed
- **Salary encryption**: Monthly salary is encrypted before storage

### ⏰ Daily Attendance Tracking
- Record check-in and check-out times for employees
- Automatic detection of late arrivals
- Automatic detection of early departures
- Track work hours per day
- View today's attendance records
- **Task summary**: Employees must enter work summary on checkout

### 👤 Employee View (Non-Admin)
- Select your employee ID to view your information
- See today's check-in/check-out status
- View your work hours and expected check-in time
- Salary information is hidden (shows ••••)

### 📋 Attendance History (Admin Only)
- View attendance records for any employee
- Filter by month
- View all employees or specific employee's history
- See detailed status (Present, Late, Absent, Partial)
- **View tasks**: Click "View" button to see full work summary for each day

### 💰 Salary Deduction Calculator (Admin Only)
- Calculate salary deductions at month-end
- Factors considered:
  - **Absent Days**: Full day deduction
  - **Late Arrivals**: Deduction based on late minutes
  - **Early Departures**: Deduction based on short hours
  - **Partial Days**: Half day deduction (only check-in or only check-out)
- Customizable deduction rate
- Detailed salary breakdown showing:
  - Total working days
  - Present/Absent/Partial days
  - Total late minutes and short hours
  - Total deduction amount and percentage
  - Final salary after deductions (decrypted)

## How to Use

### 1. Employee Check-In / Check-Out
1. Select your name from the Employees list (or add a new employee if allowed).
2. Click "Check In" when you arrive.
3. At the end of the day, click "Check Out".
4. **Before checkout**, write your "Today's Work / Tasks" in the task box or popup.
5. Click "Confirm Check Out" to complete.

### 2. Admin (Owner) Mode
1. Click the "Admin Login" button in the header.
2. Enter the Admin PIN (default: `1234` - change this in `app.js`).
3. Click "Login" to unlock full access.
4. In Admin Mode you can:
   - Add/edit/delete employees
   - View attendance history for all employees
   - See salary, deductions, and total payable amounts (decrypted)
   - Review daily task summaries for each employee
   - Export data for backup
5. Click "Logout" to return to employee view.

### 3. Data Storage & Privacy
- All data is stored locally in your browser using localStorage.
- **Sensitive fields** (salary and deductions) are encrypted using AES-GCM encryption.
- Data is only decrypted when admin logs in with correct PIN.
- PIN is never stored in localStorage - only kept in memory during active session.
- No server or database is required.
- Data persists between sessions and works offline on this device.

### 4. Month-End Salary Calculation
1. Open Admin Mode.
2. Select a month and an employee.
3. The system will calculate:
   - Total late minutes
   - Total short hours (early departures)
   - Total deductions
   - Final salary after deductions
4. All salary information is decrypted and displayed clearly.
5. You can export or copy this data for your records.

### 5. Exporting Data
1. Login as Admin.
2. Go to "Export Data" section.
3. Click "Export as JSON" for full backup (includes decrypted salaries).
4. Click "Export as CSV" for spreadsheet analysis (attendance records only).
5. Files are automatically downloaded with date stamp.

## Security Features

### Encryption Details
- **Algorithm**: AES-GCM (256-bit)
- **Key Derivation**: PBKDF2 with SHA-256 (100,000 iterations)
- **Encrypted Fields**:
  - Monthly Salary
  - Salary deductions (calculated values)
- **Non-Encrypted Fields** (for functionality):
  - Employee names and IDs
  - Check-in/check-out times
  - Task summaries
  - Work hours

### Admin PIN
- **Default PIN**: `1234`
- **Change PIN**: Edit `ADMIN_PIN` constant in `app.js` (line 3)
- **Security Note**: This is practical privacy protection, not bank-grade security. For production use, consider implementing server-side authentication.

## Deduction Calculation Logic

- **Absent Day**: Full day salary deducted
- **Late Arrival**: Deduction based on late minutes × deduction rate
- **Early Departure**: Deduction based on short hours × deduction rate
- **Partial Day**: Half day salary deducted (only check-in or only check-out)

The deduction rate is applied per hour of deviation from expected work hours (default: 1.25% per hour).

## Browser Compatibility

Works on all modern browsers that support Web Crypto API:
- Chrome (recommended)
- Firefox
- Safari (iOS 11+)
- Edge

**Note**: Web Crypto API is required for encryption. Older browsers may not support this feature.

## Getting Started

1. Open `index.html` in your web browser
2. **Change the Admin PIN** in `app.js` (line 3) for security
3. Login as admin to add employees
4. Employees can check in/out and enter task summaries
5. Calculate salary deductions at month-end
6. Export data for backup

## Configuration

### Changing Admin PIN
Edit line 3 in `app.js`:
```javascript
const ADMIN_PIN = '1234'; // Change this to your desired PIN
```

### Adjusting Deduction Rate
The default deduction rate is 1.25% per hour. This can be adjusted in the Salary Deduction Calculator interface.

## Notes

- Employee IDs must be unique
- You cannot check in/out twice for the same date
- The system uses 24-hour time format
- All calculations are done automatically
- Data is saved automatically after each action
- **Task summary is mandatory** for checkout
- Admin PIN is case-sensitive
- Encryption/decryption happens automatically - no manual steps required

## File Structure

```
attendance-sheet/
├── index.html      # Main HTML file
├── styles.css      # Styling and responsive design
├── app.js          # Main application logic (encryption, admin mode, etc.)
└── README.md       # This file
```

## Troubleshooting

### Cannot decrypt salary data
- Make sure you're using the correct Admin PIN
- If PIN was changed, old encrypted data cannot be decrypted with new PIN
- Solution: Re-add employees with new PIN, or use original PIN

### Export not working
- Make sure you're logged in as admin
- Check browser console for errors
- Some browsers may block downloads - check browser settings

### Task modal not showing
- Make sure you've selected an employee first
- Check browser console for JavaScript errors

## Future Enhancements

Potential features that could be added:
- Multiple admin accounts with different permission levels
- Password reset functionality
- Email notifications for late arrivals
- Multiple shift support
- Holiday and leave management
- Overtime calculation
- PDF report generation
- Data import functionality
- Biometric authentication
