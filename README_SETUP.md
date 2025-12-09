# Setup Instructions - Network Access

This attendance management system can now be accessed from multiple laptops on the same network.

## Prerequisites

- Node.js installed (version 14 or higher)
- All devices must be on the same network (Wi-Fi or LAN)

## Installation Steps

### 1. Install Dependencies

Open a terminal/command prompt in the `attendance-sheet` folder and run:

```bash
npm install
```

This will install:
- Express (web server)
- CORS (for cross-origin requests)

### 2. Start the Server

Run the following command:

```bash
npm start
```

Or for development with auto-restart:

```bash
npm run dev
```

### 3. Access the Application

Once the server starts, you'll see output like this:

```
========================================
🚀 Attendance Management Server Started!
========================================

📍 Local Access:
   http://localhost:3000

🌐 Network Access (from other devices):
   http://192.168.1.100:3000

💡 Make sure other devices are on the same network

📁 Data stored in: /path/to/attendance-sheet/data

⏹️  Press Ctrl+C to stop the server
```

### 4. Access from Other Laptops

1. **On the server laptop**: Note the IP address shown (e.g., `192.168.1.100`)
2. **On other laptops**: Open a web browser and go to:
   ```
   http://192.168.1.100:3000
   ```
   (Replace with the actual IP address shown)

### 5. Firewall Settings

If other devices can't access, you may need to:

**Windows:**
- Open Windows Firewall
- Allow Node.js through firewall
- Or temporarily disable firewall for testing

**Mac:**
- System Preferences → Security & Privacy → Firewall
- Allow Node.js or disable firewall temporarily

**Linux:**
```bash
sudo ufw allow 3000
```

## Data Storage

- All data is stored in the `data/` folder as JSON files:
  - `employees.json` - Employee information
  - `attendance.json` - Attendance records
  - `tasks.json` - Task assignments

- Data is shared across all devices accessing the server
- No need for separate databases - everything is file-based

## Stopping the Server

Press `Ctrl+C` in the terminal where the server is running.

## Troubleshooting

### Can't access from other devices?

1. **Check IP Address**: Make sure you're using the correct IP address shown in the server output
2. **Check Network**: Ensure all devices are on the same Wi-Fi/LAN network
3. **Check Firewall**: Temporarily disable firewall to test
4. **Check Port**: Make sure port 3000 is not blocked

### Server won't start?

1. Make sure Node.js is installed: `node --version`
2. Make sure dependencies are installed: `npm install`
3. Check if port 3000 is already in use

### Data not saving?

1. Check if `data/` folder exists and is writable
2. Check server console for error messages
3. Make sure you have write permissions in the folder

## Features

✅ **Multi-device access** - Access from any device on the network
✅ **Shared data** - All devices see the same data in real-time
✅ **File-based storage** - No database setup required
✅ **Automatic data sync** - Changes reflect immediately on all devices
✅ **Secure** - Admin PIN protection still works

## Notes

- The server must be running for the application to work
- Only one instance should run at a time
- Data is stored locally on the server machine
- For production use, consider using a proper database

