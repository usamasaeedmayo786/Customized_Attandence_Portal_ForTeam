const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');

// Middleware
app.use(cors({
    origin: true, // Allow all origins
    credentials: true
}));
app.use(express.json());
app.use(express.static(__dirname));

// Log all API requests for debugging
app.use('/api', (req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`, req.body || '');
    next();
});

// Ensure data directory exists
async function ensureDataDir() {
    try {
        await fs.mkdir(DATA_DIR, { recursive: true });
    } catch (error) {
        console.error('Error creating data directory:', error);
    }
}

// Helper function to read JSON file
async function readDataFile(filename) {
    try {
        const filePath = path.join(DATA_DIR, filename);
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return [];
        }
        throw error;
    }
}

// Helper function to write JSON file
async function writeDataFile(filename, data) {
    const filePath = path.join(DATA_DIR, filename);
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// ============================================
// API Routes
// ============================================

// Get all employees
app.get('/api/employees', async (req, res) => {
    try {
        const employees = await readDataFile('employees.json');
        res.json(employees);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Add employee
app.post('/api/employees', async (req, res) => {
    try {
        const employees = await readDataFile('employees.json');
        const newEmployee = req.body;
        
        // Check if employee ID already exists
        if (employees.some(emp => emp.id === newEmployee.id)) {
            return res.status(400).json({ error: 'Employee ID already exists' });
        }
        
        employees.push(newEmployee);
        await writeDataFile('employees.json', employees);
        res.json({ success: true, employee: newEmployee });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update employee
app.put('/api/employees/:id', async (req, res) => {
    try {
        const employees = await readDataFile('employees.json');
        const index = employees.findIndex(emp => emp.id === req.params.id);
        
        if (index === -1) {
            return res.status(404).json({ error: 'Employee not found' });
        }
        
        employees[index] = { ...employees[index], ...req.body };
        await writeDataFile('employees.json', employees);
        res.json({ success: true, employee: employees[index] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete employee
app.delete('/api/employees/:id', async (req, res) => {
    try {
        const employees = await readDataFile('employees.json');
        const filtered = employees.filter(emp => emp.id !== req.params.id);
        await writeDataFile('employees.json', filtered);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all attendance records
app.get('/api/attendance', async (req, res) => {
    try {
        const records = await readDataFile('attendance.json');
        res.json(records);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Add/Update attendance record
app.post('/api/attendance', async (req, res) => {
    try {
        const records = await readDataFile('attendance.json');
        const newRecord = req.body;
        
        // Check if record exists for same employee and date
        const index = records.findIndex(r => 
            r.employeeId === newRecord.employeeId && r.date === newRecord.date
        );
        
        if (index !== -1) {
            // Update existing record
            records[index] = { ...records[index], ...newRecord };
        } else {
            // Add new record
            records.push(newRecord);
        }
        
        await writeDataFile('attendance.json', records);
        res.json({ success: true, record: index !== -1 ? records[index] : newRecord });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update attendance record
app.put('/api/attendance/:employeeId/:date', async (req, res) => {
    try {
        const records = await readDataFile('attendance.json');
        const index = records.findIndex(r => 
            r.employeeId === req.params.employeeId && r.date === req.params.date
        );
        
        if (index === -1) {
            return res.status(404).json({ error: 'Record not found' });
        }
        
        records[index] = { ...records[index], ...req.body };
        await writeDataFile('attendance.json', records);
        res.json({ success: true, record: records[index] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete attendance record
app.delete('/api/attendance/:employeeId/:date', async (req, res) => {
    try {
        const records = await readDataFile('attendance.json');
        const filtered = records.filter(r => 
            !(r.employeeId === req.params.employeeId && r.date === req.params.date)
        );
        await writeDataFile('attendance.json', filtered);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all tasks
app.get('/api/tasks', async (req, res) => {
    try {
        const tasks = await readDataFile('tasks.json');
        res.json(tasks);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Add task
app.post('/api/tasks', async (req, res) => {
    try {
        const tasks = await readDataFile('tasks.json');
        const newTask = {
            ...req.body,
            id: Date.now().toString(),
            createdAt: new Date().toISOString()
        };
        tasks.push(newTask);
        await writeDataFile('tasks.json', tasks);
        res.json({ success: true, task: newTask });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update task
app.put('/api/tasks/:id', async (req, res) => {
    try {
        const tasks = await readDataFile('tasks.json');
        const index = tasks.findIndex(t => t.id === req.params.id);
        
        if (index === -1) {
            return res.status(404).json({ error: 'Task not found' });
        }
        
        tasks[index] = { ...tasks[index], ...req.body };
        await writeDataFile('tasks.json', tasks);
        res.json({ success: true, task: tasks[index] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete task
app.delete('/api/tasks/:id', async (req, res) => {
    try {
        const tasks = await readDataFile('tasks.json');
        const filtered = tasks.filter(t => t.id !== req.params.id);
        await writeDataFile('tasks.json', filtered);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Serve index.html for root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
async function startServer() {
    await ensureDataDir();
    
    // Get local IP address (only for local development)
    const os = require('os');
    const networkInterfaces = os.networkInterfaces();
    let localIP = 'localhost';
    
    if (process.env.NODE_ENV !== 'production') {
        for (const interfaceName in networkInterfaces) {
            const addresses = networkInterfaces[interfaceName];
            for (const addr of addresses) {
                if (addr.family === 'IPv4' && !addr.internal) {
                    localIP = addr.address;
                    break;
                }
            }
            if (localIP !== 'localhost') break;
        }
    }
    
    const host = '0.0.0.0';
    
    app.listen(PORT, host, () => {
        console.log('\n========================================');
        console.log('🚀 Attendance Management Server Started!');
        console.log('========================================');
        
        if (process.env.NODE_ENV === 'production') {
            console.log(`\n🌐 Production Mode - Accessible from anywhere!`);
            console.log(`   Port: ${PORT}`);
            console.log(`\n📁 Data stored in: ${DATA_DIR}`);
            console.log(`\n⏹️  Press Ctrl+C to stop the server\n`);
        } else {
            console.log(`\n📍 Local Access:`);
            console.log(`   http://localhost:${PORT}`);
            console.log(`\n🌐 Network Access (from other devices):`);
            console.log(`   http://${localIP}:${PORT}`);
            console.log(`\n💡 Make sure other devices are on the same network`);
            console.log(`\n📁 Data stored in: ${DATA_DIR}`);
            console.log(`\n⏹️  Press Ctrl+C to stop the server\n`);
        }
    });
}

startServer().catch(console.error);

