// ============================================
// Configuration & Constants
// ============================================
const ADMIN_PIN = '1999'; // Change this to your desired PIN
const TIMEZONE = 'Asia/Karachi'; // Pakistan timezone
let isAdmin = false;
let currentAdminPin = null; // PIN stored in memory only

// ============================================
// Timezone Helper Functions
// ============================================
function getPakistanTime() {
    return new Date(new Date().toLocaleString('en-US', { timeZone: TIMEZONE }));
}

function formatPakistanTime(date = null) {
    const pakDate = date ? new Date(date.toLocaleString('en-US', { timeZone: TIMEZONE })) : getPakistanTime();
    return pakDate.toTimeString().slice(0, 5); // Returns HH:MM format
}

function getPakistanDate() {
    const pakDate = getPakistanTime();
    return pakDate.toISOString().split('T')[0]; // Returns YYYY-MM-DD format
}

function parseTimeInput(timeStr) {
    if (!timeStr) return null;
    
    // Remove whitespace and convert to lowercase
    timeStr = timeStr.trim().toLowerCase();
    
    // Check if it's 24-hour format (contains only numbers and colon, or ends with :00)
    const is24Hour = /^\d{1,2}:\d{2}$/.test(timeStr) && !timeStr.includes('am') && !timeStr.includes('pm');
    
    if (is24Hour) {
        // 24-hour format (e.g., "18:30")
        const [hours, minutes] = timeStr.split(':').map(Number);
        if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
            return { hours, minutes, formatted: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}` };
        }
    } else {
        // 12-hour format (e.g., "6:30pm" or "6:30 pm")
        const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(am|pm)/);
        if (match) {
            let hours = parseInt(match[1]);
            const minutes = parseInt(match[2]);
            const period = match[3];
            
            if (period === 'pm' && hours !== 12) {
                hours += 12;
            } else if (period === 'am' && hours === 12) {
                hours = 0;
            }
            
            if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
                return { hours, minutes, formatted: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}` };
            }
        }
    }
    
    return null;
}

// ============================================
// API Configuration
// ============================================
const API_BASE_URL = window.location.origin;

// ============================================
// Data Storage (loaded from API)
// ============================================
let employees = [];
let attendanceRecords = [];
let tasks = [];

// ============================================
// API Helper Functions
// ============================================
async function apiGet(endpoint) {
    try {
        const url = `${API_BASE_URL}/api/${endpoint}`;
        console.log(`[API] GET ${url}`); // Debug log
        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include'
        });
        if (!response.ok) {
            const errorText = await response.text();
            console.error(`[API] Error ${response.status}:`, errorText);
            throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
        }
        return await response.json();
    } catch (error) {
        console.error(`[API] Error fetching ${endpoint}:`, error);
        showStatus(`Error loading data: ${error.message}`, 'error');
        return [];
    }
}

async function apiPost(endpoint, data) {
    try {
        const url = `${API_BASE_URL}/api/${endpoint}`;
        console.log(`[API] POST ${url}`, data); // Debug log
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(data)
        });
        if (!response.ok) {
            const errorText = await response.text();
            console.error(`[API] Error ${response.status}:`, errorText);
            throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
        }
        return await response.json();
    } catch (error) {
        console.error(`[API] Error posting to ${endpoint}:`, error);
        throw error;
    }
}

async function apiPut(endpoint, data) {
    try {
        const url = `${API_BASE_URL}/api/${endpoint}`;
        console.log(`[API] PUT ${url}`, data); // Debug log
        const response = await fetch(url, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(data)
        });
        if (!response.ok) {
            const errorText = await response.text();
            console.error(`[API] Error ${response.status}:`, errorText);
            throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
        }
        return await response.json();
    } catch (error) {
        console.error(`[API] Error putting to ${endpoint}:`, error);
        throw error;
    }
}

async function apiDelete(endpoint) {
    try {
        const url = `${API_BASE_URL}/api/${endpoint}`;
        console.log(`[API] DELETE ${url}`); // Debug log
        const response = await fetch(url, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include'
        });
        if (!response.ok) {
            const errorText = await response.text();
            console.error(`[API] Error ${response.status}:`, errorText);
            throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
        }
        return await response.json();
    } catch (error) {
        console.error(`[API] Error deleting ${endpoint}:`, error);
        throw error;
    }
}

// Load data from API
async function loadDataFromAPI() {
    try {
        console.log('[APP] Loading data from API...');
        employees = await apiGet('employees');
        attendanceRecords = await apiGet('attendance');
        tasks = await apiGet('tasks');
        console.log('[APP] Data loaded:', {
            employees: employees.length,
            attendanceRecords: attendanceRecords.length,
            tasks: tasks.length
        });
    } catch (error) {
        console.error('[APP] Error loading data:', error);
        showStatus('Error loading data. Please refresh the page.', 'error');
    }
}

// ============================================
// Encryption Functions (Web Crypto API)
// ============================================
async function getCryptoKeyFromPin(pin) {
    // Derive a key from the PIN using PBKDF2
    const encoder = new TextEncoder();
    const data = encoder.encode(pin);
    const keyMaterial = await window.crypto.subtle.importKey(
        'raw',
        data,
        'PBKDF2',
        false,
        ['deriveBits', 'deriveKey']
    );
    
    const salt = encoder.encode('attendance-salt-v1'); // Fixed salt for consistency
    const key = await window.crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt,
            iterations: 100000,
            hash: 'SHA-256'
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    );
    
    return key;
}

async function encryptText(plainText, pin) {
    try {
        if (!plainText) return '';
        const key = await getCryptoKeyFromPin(pin);
        const encoder = new TextEncoder();
        const data = encoder.encode(plainText);
        
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const encrypted = await window.crypto.subtle.encrypt(
            { name: 'AES-GCM', iv: iv },
            key,
            data
        );
        
        // Combine IV and encrypted data
        const combined = new Uint8Array(iv.length + encrypted.byteLength);
        combined.set(iv);
        combined.set(new Uint8Array(encrypted), iv.length);
        
        // Convert to base64 for storage
        return btoa(String.fromCharCode(...combined));
    } catch (error) {
        console.error('Encryption error:', error);
        return '';
    }
}

async function decryptText(cipherText, pin) {
    try {
        if (!cipherText) return '';
        const key = await getCryptoKeyFromPin(pin);
        
        // Convert from base64
        const combined = Uint8Array.from(atob(cipherText), c => c.charCodeAt(0));
        
        const iv = combined.slice(0, 12);
        const encrypted = combined.slice(12);
        
        const decrypted = await window.crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: iv },
            key,
            encrypted
        );
        
        const decoder = new TextDecoder();
        return decoder.decode(decrypted);
    } catch (error) {
        console.error('Decryption error:', error);
        return '***';
    }
}

// ============================================
// Admin Mode Functions
// ============================================
function initializeAdminMode() {
    const adminModal = document.getElementById('adminModal');
    const adminLoginBtn = document.getElementById('adminLoginBtn');
    const adminLogoutBtn = document.getElementById('adminLogoutBtn');
    const adminLoginForm = document.getElementById('adminLoginForm');
    const closeModal = document.querySelector('.close');
    
    adminLoginBtn.addEventListener('click', () => {
        adminModal.classList.add('show');
    });
    
    closeModal.addEventListener('click', () => {
        adminModal.classList.remove('show');
        document.getElementById('adminPin').value = '';
        document.getElementById('adminLoginError').classList.remove('show');
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === adminModal) {
            adminModal.classList.remove('show');
            document.getElementById('adminPin').value = '';
            document.getElementById('adminLoginError').classList.remove('show');
        }
    });
    
    adminLoginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pin = document.getElementById('adminPin').value;
        
        if (pin === ADMIN_PIN) {
            isAdmin = true;
            currentAdminPin = pin;
            adminModal.classList.remove('show');
            document.getElementById('adminPin').value = '';
            updateUIForAdminMode();
            showStatus('Admin mode activated', 'success');
        } else {
            document.getElementById('adminLoginError').textContent = 'Invalid PIN';
            document.getElementById('adminLoginError').classList.add('show');
        }
    });
    
    adminLogoutBtn.addEventListener('click', () => {
        isAdmin = false;
        currentAdminPin = null;
        updateUIForAdminMode();
        showStatus('Logged out', 'success');
    });
}

function updateUIForAdminMode() {
    const adminSections = document.querySelectorAll('.admin-only');
    const employeeSections = document.querySelectorAll('.employee-view');
    const adminLoginBtn = document.getElementById('adminLoginBtn');
    const adminLogoutBtn = document.getElementById('adminLogoutBtn');
    const adminStatus = document.getElementById('adminStatus');
    
    if (isAdmin) {
        adminSections.forEach(section => section.classList.add('admin-visible'));
        employeeSections.forEach(section => section.classList.remove('admin-visible'));
        adminLoginBtn.style.display = 'none';
        adminLogoutBtn.style.display = 'inline-block';
        adminStatus.textContent = '🔓 Admin Mode Active';
        adminStatus.classList.add('active');
    } else {
        adminSections.forEach(section => section.classList.remove('admin-visible'));
        employeeSections.forEach(section => section.classList.add('admin-visible'));
        adminLoginBtn.style.display = 'inline-block';
        adminLogoutBtn.style.display = 'none';
        adminStatus.textContent = '';
        adminStatus.classList.remove('active');
    }
    
    // Reload data to show/hide encrypted fields
    loadEmployees();
    loadTodayAttendance();
    loadEmployeeInfoView();
}

// ============================================
// Initialize
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
    // Set today's date as default (Pakistan time)
    const today = getPakistanDate();
    document.getElementById('attendanceDate').value = today;
    const adminRecordDate = document.getElementById('adminRecordDate');
    if (adminRecordDate) adminRecordDate.value = today;
    
    // Set current month as default (Pakistan time)
    const pakDate = getPakistanTime();
    const currentMonth = pakDate.toISOString().slice(0, 7);
    document.getElementById('historyMonth').value = currentMonth;
    document.getElementById('salaryMonth').value = currentMonth;
    const myHistoryMonth = document.getElementById('myHistoryMonth');
    if (myHistoryMonth) myHistoryMonth.value = currentMonth;
    
    // Initialize admin mode
    initializeAdminMode();
    updateUIForAdminMode();
    
    // Initialize task modal
    initializeTaskModal();
    
    // Initialize edit record modal
    initializeEditRecordModal();
    
    // Initialize task management modal
    initializeTaskManagementModal();
    
    // Load initial data from API
    await loadDataFromAPI();
    loadEmployees();
    loadTodayAttendance();
    loadEmployeeInfoView();
    
    // Event listeners
    document.getElementById('employeeForm').addEventListener('submit', addEmployee);
    document.getElementById('checkInBtn').addEventListener('click', checkIn);
    document.getElementById('checkOutBtn').addEventListener('click', showTaskModal);
    document.getElementById('viewHistoryBtn').addEventListener('click', viewHistory);
    document.getElementById('calculateSalaryBtn').addEventListener('click', calculateSalary);
    document.getElementById('attendanceDate').addEventListener('change', loadTodayAttendance);
    document.getElementById('employeeSelectView').addEventListener('change', loadEmployeeInfoView);
    const viewMyHistoryBtn = document.getElementById('viewMyHistoryBtn');
    if (viewMyHistoryBtn) viewMyHistoryBtn.addEventListener('click', viewMyAttendanceHistory);
    document.getElementById('exportJsonBtn').addEventListener('click', exportDataAsJSON);
    document.getElementById('exportCsvBtn').addEventListener('click', exportDataAsCSV);
    document.getElementById('editRecordBtn').addEventListener('click', showEditRecordModal);
    document.getElementById('deleteRecordBtn').addEventListener('click', deleteRecord);
    document.getElementById('resetRecordBtn').addEventListener('click', resetRecord);
    document.getElementById('addTaskBtn').addEventListener('click', showAddTaskModal);
    document.getElementById('viewTasksBtn').addEventListener('click', viewTasks);
    document.getElementById('taskFormAdmin').addEventListener('submit', saveTask);
    
    // Set default task month
    const taskMonth = document.getElementById('taskMonth');
    if (taskMonth) {
        taskMonth.value = pakDate.toISOString().slice(0, 7);
    }
});

// ============================================
// Task Modal Functions
// ============================================
function initializeTaskModal() {
    const taskModal = document.getElementById('taskModal');
    const taskViewModal = document.getElementById('taskViewModal');
    const closeTask = document.querySelector('.close-task');
    const closeTaskView = document.querySelector('.close-task-view');
    const confirmCheckoutBtn = document.getElementById('confirmCheckoutBtn');
    const cancelCheckoutBtn = document.getElementById('cancelCheckoutBtn');
    
    closeTask.addEventListener('click', () => {
        taskModal.classList.remove('show');
        document.getElementById('checkoutTasksInput').value = '';
    });
    
    closeTaskView.addEventListener('click', () => {
        taskViewModal.classList.remove('show');
    });
    
    cancelCheckoutBtn.addEventListener('click', () => {
        taskModal.classList.remove('show');
        document.getElementById('checkoutTasksInput').value = '';
    });
    
    confirmCheckoutBtn.addEventListener('click', () => {
        const tasks = document.getElementById('checkoutTasksInput').value.trim();
        if (!tasks) {
            alert('Please enter your work summary before checking out.');
            return;
        }
        taskModal.classList.remove('show');
        checkOut(tasks);
        document.getElementById('checkoutTasksInput').value = '';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === taskModal) {
            taskModal.classList.remove('show');
            document.getElementById('checkoutTasksInput').value = '';
        }
        if (e.target === taskViewModal) {
            taskViewModal.classList.remove('show');
        }
    });
}

function showTaskModal() {
    const employeeId = document.getElementById('attendanceEmployee').value;
    if (!employeeId) {
        showStatus('Please select an employee', 'error');
        return;
    }
    document.getElementById('taskModal').classList.add('show');
}

function showTaskView(tasks, employeeName, date) {
    const taskViewModal = document.getElementById('taskViewModal');
    const taskViewContent = document.getElementById('taskViewContent');
    // Escape HTML to prevent XSS
    const escapedTasks = tasks.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
    const escapedName = employeeName.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    taskViewContent.innerHTML = `
        <p><strong>Employee:</strong> ${escapedName}</p>
        <p><strong>Date:</strong> ${date}</p>
        <hr style="margin: 15px 0;">
        <p><strong>Work Summary:</strong></p>
        <div style="margin-top: 10px;">${escapedTasks || 'No work summary provided.'}</div>
    `;
    taskViewModal.classList.add('show');
}

// Make function globally accessible for onclick handlers
window.showTaskView = showTaskView;

// ============================================
// Admin Record Management Functions
// ============================================
function initializeEditRecordModal() {
    const editModal = document.getElementById('editRecordModal');
    const closeEdit = document.querySelector('.close-edit-record');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    const editRecordForm = document.getElementById('editRecordForm');
    
    closeEdit.addEventListener('click', () => {
        editModal.classList.remove('show');
    });
    
    cancelEditBtn.addEventListener('click', () => {
        editModal.classList.remove('show');
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === editModal) {
            editModal.classList.remove('show');
        }
    });
    
    editRecordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveEditedRecord();
    });
}

function showEditRecordModal(employeeId = null, date = null) {
    if (!isAdmin) {
        alert('Only admin can edit records');
        return;
    }
    
    const editModal = document.getElementById('editRecordModal');
    const editEmployee = document.getElementById('editEmployee');
    const editDate = document.getElementById('editDate');
    const editCheckIn = document.getElementById('editCheckIn');
    const editCheckOut = document.getElementById('editCheckOut');
    const editLeaveType = document.getElementById('editLeaveType');
    const editTasks = document.getElementById('editTasks');
    const editNotes = document.getElementById('editNotes');
    
    // Populate employee dropdown
    editEmployee.innerHTML = '<option value="">-- Select Employee --</option>';
    employees.forEach(emp => {
        const option = document.createElement('option');
        option.value = emp.id;
        option.textContent = `${emp.name} (${emp.id})`;
        editEmployee.appendChild(option);
    });
    
    // If employeeId and date provided, load existing record
    if (employeeId && date) {
        editEmployee.value = employeeId;
        editDate.value = date;
        loadRecordForEdit(employeeId, date);
    } else {
        // Use admin record management fields
        const adminDate = document.getElementById('adminRecordDate').value;
        const adminEmployee = document.getElementById('adminRecordEmployee').value;
        if (adminDate && adminEmployee) {
            editDate.value = adminDate;
            editEmployee.value = adminEmployee;
            loadRecordForEdit(adminEmployee, adminDate);
        } else {
            // New record
            editDate.value = adminDate || getPakistanDate();
            editCheckIn.value = '';
            editCheckOut.value = '';
            editLeaveType.value = 'normal';
            editTasks.value = '';
            editNotes.value = '';
        }
    }
    
    editModal.classList.add('show');
}

function loadRecordForEdit(employeeId, date) {
    const record = attendanceRecords.find(r => r.employeeId === employeeId && r.date === date);
    const editCheckIn = document.getElementById('editCheckIn');
    const editCheckOut = document.getElementById('editCheckOut');
    const editLeaveType = document.getElementById('editLeaveType');
    const editTasks = document.getElementById('editTasks');
    const editNotes = document.getElementById('editNotes');
    
    if (record) {
        editCheckIn.value = record.checkIn || '';
        editCheckOut.value = record.checkOut || '';
        editLeaveType.value = record.leaveType || 'normal';
        editTasks.value = record.tasksSummary || '';
        editNotes.value = record.adminNotes || '';
    } else {
        editCheckIn.value = '';
        editCheckOut.value = '';
        editLeaveType.value = 'normal';
        editTasks.value = '';
        editNotes.value = '';
    }
}

async function saveEditedRecord() {
    const employeeId = document.getElementById('editEmployee').value;
    const date = document.getElementById('editDate').value;
    const checkIn = document.getElementById('editCheckIn').value;
    const checkOut = document.getElementById('editCheckOut').value;
    const leaveType = document.getElementById('editLeaveType').value;
    const tasks = document.getElementById('editTasks').value;
    const notes = document.getElementById('editNotes').value;
    
    if (!employeeId || !date) {
        alert('Please select employee and date');
        return;
    }
    
    const employee = employees.find(emp => emp.id === employeeId);
    if (!employee) {
        alert('Employee not found');
        return;
    }
    
    let record = attendanceRecords.find(r => r.employeeId === employeeId && r.date === date);
    
    if (record) {
        // Update existing record
        record.checkIn = checkIn || undefined;
        record.checkOut = checkOut || undefined;
        record.leaveType = leaveType;
        record.tasksSummary = tasks;
        record.adminNotes = notes;
        record.isFullDayOff = (leaveType === 'approved-off' || leaveType === 'unapproved-off');
        
        // Recalculate work hours if both times provided
        if (checkIn && checkOut) {
            const [inHour, inMin] = checkIn.split(':').map(Number);
            const [outHour, outMin] = checkOut.split(':').map(Number);
            const inMinutes = inHour * 60 + inMin;
            const outMinutes = outHour * 60 + outMin;
            record.workHours = (outMinutes - inMinutes) / 60;
            
            const expectedHours = leaveType === 'half-leave' 
                ? employee.workHoursPerDay / 2 
                : employee.workHoursPerDay;
            
            record.isEarlyLeave = record.workHours < expectedHours;
            record.shortHours = record.isEarlyLeave ? expectedHours - record.workHours : 0;
            
            // Recalculate late minutes
            const [expectedHour, expectedMin] = employee.expectedCheckIn.split(':').map(Number);
            const expectedMinutes = expectedHour * 60 + expectedMin;
            record.isLate = inMinutes > expectedMinutes;
            record.lateMinutes = record.isLate ? inMinutes - expectedMinutes : 0;
        }
    } else {
        // Create new record
        record = {
            employeeId,
            employeeName: employee.name,
            date,
            checkIn: checkIn || undefined,
            checkOut: checkOut || undefined,
            leaveType: leaveType,
            tasksSummary: tasks,
            adminNotes: notes,
            isFullDayOff: (leaveType === 'approved-off' || leaveType === 'unapproved-off')
        };
        
        if (checkIn && checkOut) {
            const [inHour, inMin] = checkIn.split(':').map(Number);
            const [outHour, outMin] = checkOut.split(':').map(Number);
            const inMinutes = inHour * 60 + inMin;
            const outMinutes = outHour * 60 + outMin;
            record.workHours = (outMinutes - inMinutes) / 60;
            
            const expectedHours = leaveType === 'half-leave' 
                ? employee.workHoursPerDay / 2 
                : employee.workHoursPerDay;
            
            record.isEarlyLeave = record.workHours < expectedHours;
            record.shortHours = record.isEarlyLeave ? expectedHours - record.workHours : 0;
            
            const [expectedHour, expectedMin] = employee.expectedCheckIn.split(':').map(Number);
            const expectedMinutes = expectedHour * 60 + expectedMin;
            record.isLate = inMinutes > expectedMinutes;
            record.lateMinutes = record.isLate ? inMinutes - expectedMinutes : 0;
        }
        
        attendanceRecords.push(record);
    }
    
    try {
        await apiPost('attendance', record);
        await loadDataFromAPI();
        loadTodayAttendance();
        loadEmployeeInfoView();
        document.getElementById('editRecordModal').classList.remove('show');
        showStatus('Record updated successfully', 'success');
    } catch (error) {
        showStatus('Error updating record: ' + error.message, 'error');
    }
}

async function deleteRecord(employeeId = null, date = null) {
    if (!isAdmin) {
        alert('Only admin can delete records');
        return;
    }
    
    if (!employeeId || !date) {
        employeeId = document.getElementById('adminRecordEmployee').value;
        date = document.getElementById('adminRecordDate').value;
    }
    
    if (!employeeId || !date) {
        alert('Please select employee and date');
        return;
    }
    
    if (!confirm(`Are you sure you want to delete the record for ${date}?`)) {
        return;
    }
    
    try {
        await apiDelete(`attendance/${employeeId}/${date}`);
        await loadDataFromAPI();
        loadTodayAttendance();
        loadEmployeeInfoView();
        showStatus('Record deleted successfully', 'success');
    } catch (error) {
        alert('Error deleting record: ' + error.message);
    }
}

async function resetRecord() {
    if (!isAdmin) {
        alert('Only admin can reset records');
        return;
    }
    
    const employeeId = document.getElementById('adminRecordEmployee').value;
    const date = document.getElementById('adminRecordDate').value;
    
    if (!employeeId || !date) {
        alert('Please select employee and date');
        return;
    }
    
    if (!confirm(`Are you sure you want to reset the record for ${date}? This will clear all attendance data for this day.`)) {
        return;
    }
    
    try {
        await apiDelete(`attendance/${employeeId}/${date}`);
        await loadDataFromAPI();
        loadTodayAttendance();
        loadEmployeeInfoView();
        showStatus('Record reset successfully', 'success');
    } catch (error) {
        alert('Error resetting record: ' + error.message);
    }
}

// Make functions globally accessible
window.showEditRecordModal = showEditRecordModal;
window.deleteRecord = deleteRecord;

// ============================================
// Employee Management Functions
// ============================================
async function addEmployee(e) {
    e.preventDefault();
    
    if (!isAdmin) {
        alert('Only admin can add employees');
        return;
    }
    
    const name = document.getElementById('employeeName').value.trim();
    const id = document.getElementById('employeeId').value.trim();
    const salary = parseFloat(document.getElementById('monthlySalary').value);
    const workHours = parseFloat(document.getElementById('workHours').value);
    const checkInTime = document.getElementById('checkInTime').value;
    
    // Check if employee ID already exists
    if (employees.some(emp => emp.id === id)) {
        alert('Employee ID already exists!');
        return;
    }
    
    // Encrypt sensitive salary data
    const encryptedSalary = await encryptText(salary.toString(), currentAdminPin || ADMIN_PIN);
    
    const employee = {
        id,
        name,
        monthlySalary: encryptedSalary, // Encrypted
        workHoursPerDay: workHours,
        expectedCheckIn: checkInTime,
        createdAt: getPakistanTime().toISOString()
    };
    
    try {
        await apiPost('employees', employee);
        await loadDataFromAPI();
        loadEmployees();
        loadEmployeeInfoView();
        
        // Reset form
        document.getElementById('employeeForm').reset();
        document.getElementById('workHours').value = 8;
        document.getElementById('checkInTime').value = '09:00';
        
        alert('Employee added successfully!');
    } catch (error) {
        alert('Error adding employee: ' + error.message);
    }
}

async function deleteEmployee(employeeId) {
    if (!isAdmin) {
        alert('Only admin can delete employees');
        return;
    }
    
    if (confirm('Are you sure you want to delete this employee?')) {
        try {
            await apiDelete(`employees/${employeeId}`);
            // Also delete related attendance records
            const recordsToDelete = attendanceRecords.filter(r => r.employeeId === employeeId);
            for (const record of recordsToDelete) {
                await apiDelete(`attendance/${record.employeeId}/${record.date}`);
            }
            await loadDataFromAPI();
            loadEmployees();
            loadTodayAttendance();
            loadEmployeeInfoView();
        } catch (error) {
            alert('Error deleting employee: ' + error.message);
        }
    }
}

async function loadEmployees() {
    const employeeList = document.getElementById('employeeList');
    const attendanceEmployee = document.getElementById('attendanceEmployee');
    const historyEmployee = document.getElementById('historyEmployee');
    const salaryEmployee = document.getElementById('salaryEmployee');
    const employeeSelectView = document.getElementById('employeeSelectView');
    const adminRecordEmployee = document.getElementById('adminRecordEmployee');
    const editEmployee = document.getElementById('editEmployee');
    
    // Clear existing options (except first option)
    attendanceEmployee.innerHTML = '<option value="">-- Select Employee --</option>';
    historyEmployee.innerHTML = '<option value="">-- All Employees --</option>';
    salaryEmployee.innerHTML = '<option value="">-- Select Employee --</option>';
    employeeSelectView.innerHTML = '<option value="">-- Select Your ID --</option>';
    if (adminRecordEmployee) adminRecordEmployee.innerHTML = '<option value="">-- Select Employee --</option>';
    
    if (employees.length === 0) {
        employeeList.innerHTML = '<div class="empty-state">No employees added yet</div>';
        return;
    }
    
    // Decrypt salary for admin view
    let displayEmployees = employees;
    if (isAdmin && currentAdminPin) {
        displayEmployees = await Promise.all(employees.map(async (emp) => {
            if (emp.monthlySalary && typeof emp.monthlySalary === 'string' && emp.monthlySalary.length > 20) {
                const decrypted = await decryptText(emp.monthlySalary, currentAdminPin);
                return { ...emp, monthlySalaryDisplay: decrypted !== '***' ? parseFloat(decrypted) : '***' };
            }
            return { ...emp, monthlySalaryDisplay: emp.monthlySalary };
        }));
    }
    
    employeeList.innerHTML = displayEmployees.map(emp => {
        // Salary only visible to admin
        const salaryDisplay = isAdmin && emp.monthlySalaryDisplay 
            ? `₹${emp.monthlySalaryDisplay.toLocaleString('en-IN', {minimumFractionDigits: 2})}`
            : '••••';
        
        return `
            <div class="employee-card">
                <h4>${emp.name}</h4>
                <p><strong>ID:</strong> ${emp.id}</p>
                <p><strong>Salary:</strong> ${salaryDisplay}</p>
                <p><strong>Work Hours:</strong> ${emp.workHoursPerDay} hrs/day</p>
                <p><strong>Check-in Time:</strong> ${emp.expectedCheckIn}</p>
                ${isAdmin ? `<button class="delete-btn" onclick="deleteEmployee('${emp.id}')">Delete</button>` : ''}
            </div>
        `;
    }).join('');
    
    // Populate dropdowns
    employees.forEach(emp => {
        const option1 = document.createElement('option');
        option1.value = emp.id;
        option1.textContent = `${emp.name} (${emp.id})`;
        attendanceEmployee.appendChild(option1);
        
        const option2 = document.createElement('option');
        option2.value = emp.id;
        option2.textContent = `${emp.name} (${emp.id})`;
        historyEmployee.appendChild(option2);
        
        const option3 = document.createElement('option');
        option3.value = emp.id;
        option3.textContent = `${emp.name} (${emp.id})`;
        salaryEmployee.appendChild(option3);
        
        const option4 = document.createElement('option');
        option4.value = emp.id;
        option4.textContent = `${emp.name} (${emp.id})`;
        employeeSelectView.appendChild(option4);
        
        const myHistoryEmployee = document.getElementById('myHistoryEmployee');
        if (myHistoryEmployee) {
            const option5 = document.createElement('option');
            option5.value = emp.id;
            option5.textContent = `${emp.name} (${emp.id})`;
            myHistoryEmployee.appendChild(option5);
        }
        
        if (adminRecordEmployee) {
            const option6 = document.createElement('option');
            option6.value = emp.id;
            option6.textContent = `${emp.name} (${emp.id})`;
            adminRecordEmployee.appendChild(option6);
        }
        
        // Populate task employee dropdowns
        const taskEmployee = document.getElementById('taskEmployee');
        const taskFormEmployee = document.getElementById('taskFormEmployee');
        
        if (taskEmployee) {
            const option6 = document.createElement('option');
            option6.value = emp.id;
            option6.textContent = `${emp.name} (${emp.id})`;
            taskEmployee.appendChild(option6);
        }
    });
}

async function loadEmployeeInfoView() {
    const employeeId = document.getElementById('employeeSelectView').value;
    const employeeInfoView = document.getElementById('employeeInfoView');
    
    if (!employeeId) {
        employeeInfoView.innerHTML = '<p>Select your employee ID to view your information.</p>';
        return;
    }
    
    const employee = employees.find(emp => emp.id === employeeId);
    if (!employee) {
        employeeInfoView.innerHTML = '<p>Employee not found.</p>';
        return;
    }
    
    // Get today's attendance
    const today = document.getElementById('attendanceDate').value;
    const todayRecord = attendanceRecords.find(r => r.employeeId === employeeId && r.date === today);
    
    let statusText = 'Not checked in';
    let checkInTime = '-';
    let checkOutTime = '-';
    
    if (todayRecord) {
        if (todayRecord.checkIn && todayRecord.checkOut) {
            statusText = 'Present';
            checkInTime = todayRecord.checkIn;
            checkOutTime = todayRecord.checkOut;
        } else if (todayRecord.checkIn) {
            statusText = 'Checked In';
            checkInTime = todayRecord.checkIn;
        } else if (todayRecord.checkOut) {
            statusText = 'Checked Out';
            checkOutTime = todayRecord.checkOut;
        }
    }
    
    employeeInfoView.innerHTML = `
        <div class="employee-info-card">
            <h3>${employee.name}</h3>
            <div class="info-item">
                <span class="info-label">Employee ID:</span>
                <span class="info-value">${employee.id}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Today's Status:</span>
                <span class="info-value">${statusText}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Check-in Time:</span>
                <span class="info-value">${checkInTime}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Check-out Time:</span>
                <span class="info-value">${checkOutTime}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Monthly Salary:</span>
                <span class="info-value encrypted">•••• (Admin Only)</span>
            </div>
            <div class="info-item">
                <span class="info-label">Work Hours/Day:</span>
                <span class="info-value">${employee.workHoursPerDay} hrs</span>
            </div>
            <div class="info-item">
                <span class="info-label">Expected Check-in:</span>
                <span class="info-value">${employee.expectedCheckIn}</span>
            </div>
        </div>
    `;
}

// ============================================
// Attendance Functions
// ============================================
async function checkIn() {
    const employeeId = document.getElementById('attendanceEmployee').value;
    const date = document.getElementById('attendanceDate').value;
    const leaveType = document.getElementById('leaveType').value;
    
    if (!employeeId) {
        showStatus('Please select an employee', 'error');
        return;
    }
    
    const employee = employees.find(emp => emp.id === employeeId);
    if (!employee) {
        showStatus('Employee not found', 'error');
        return;
    }
    
    // Handle leave types that don't require check-in
    if (leaveType === 'approved-off' || leaveType === 'unapproved-off') {
        // Create record without check-in
        const existingRecord = attendanceRecords.find(record => 
            record.employeeId === employeeId && 
            record.date === date
        );
        
        if (existingRecord) {
            showStatus('Record already exists for this date', 'error');
            return;
        }
        
        const record = {
            employeeId,
            employeeName: employee.name,
            date,
            leaveType: leaveType,
            isFullDayOff: true
        };
        
        attendanceRecords.push(record);
        try {
            await apiPost('attendance', record);
            await loadDataFromAPI();
            loadTodayAttendance();
            loadEmployeeInfoView();
            showStatus(`Recorded as ${getLeaveTypeLabel(leaveType)}`, 'success');
        } catch (error) {
            showStatus('Error saving attendance: ' + error.message, 'error');
        }
        return;
    }
    
    // For work from home, half leave, or normal - proceed with check-in
    const now = getPakistanTime();
    const currentTime = formatPakistanTime(now);
    const dateTime = now.toISOString();
    
    // Check if already checked in today
    const existingRecord = attendanceRecords.find(record => 
        record.employeeId === employeeId && 
        record.date === date &&
        record.checkIn
    );
    
    if (existingRecord) {
        showStatus('Already checked in for this date', 'error');
        return;
    }
    
    // Check if late (only for normal and work-from-home)
    let isLate = false;
    let lateMinutes = 0;
    if (leaveType === 'normal' || leaveType === 'work-from-home') {
        const [checkInHour, checkInMin] = currentTime.split(':').map(Number);
        const [expectedHour, expectedMin] = employee.expectedCheckIn.split(':').map(Number);
        const checkInMinutes = checkInHour * 60 + checkInMin;
        const expectedMinutes = expectedHour * 60 + expectedMin;
        isLate = checkInMinutes > expectedMinutes;
        lateMinutes = isLate ? checkInMinutes - expectedMinutes : 0;
    }
    
    const record = {
        employeeId,
        employeeName: employee.name,
        date,
        checkIn: currentTime,
        checkInDateTime: dateTime,
        leaveType: leaveType,
        isLate: isLate,
        lateMinutes: lateMinutes
    };
    
    // Check if there's a partial record (check-out without check-in)
    const partialIndex = attendanceRecords.findIndex(r => 
        r.employeeId === employeeId && 
        r.date === date && 
        r.checkOut && 
        !r.checkIn
    );
    
    if (partialIndex !== -1) {
        attendanceRecords[partialIndex].checkIn = currentTime;
        attendanceRecords[partialIndex].checkInDateTime = dateTime;
        attendanceRecords[partialIndex].leaveType = leaveType;
        attendanceRecords[partialIndex].isLate = isLate;
        attendanceRecords[partialIndex].lateMinutes = lateMinutes;
    } else {
        attendanceRecords.push(record);
    }
    
    try {
        await apiPost('attendance', record);
        await loadDataFromAPI();
        loadTodayAttendance();
        loadEmployeeInfoView();
        showStatus(`Checked in at ${currentTime}${isLate ? ' (Late)' : ''} - ${getLeaveTypeLabel(leaveType)}`, 'success');
    } catch (error) {
        showStatus('Error saving attendance: ' + error.message, 'error');
    }
}

async function checkOut(tasksSummary) {
    const employeeId = document.getElementById('attendanceEmployee').value;
    const date = document.getElementById('attendanceDate').value;
    const leaveType = document.getElementById('leaveType').value;
    
    if (!employeeId) {
        showStatus('Please select an employee', 'error');
        return;
    }
    
    const employee = employees.find(emp => emp.id === employeeId);
    if (!employee) {
        showStatus('Employee not found', 'error');
        return;
    }
    
    // Handle leave types that don't require check-out
    if (leaveType === 'approved-off' || leaveType === 'unapproved-off') {
        // These should have been handled in checkIn, but handle here too
        const existingRecord = attendanceRecords.find(r => 
            r.employeeId === employeeId && 
            r.date === date
        );
        
        if (!existingRecord) {
            const record = {
                employeeId,
                employeeName: employee.name,
                date,
                leaveType: leaveType,
                isFullDayOff: true,
                tasksSummary: tasksSummary || ''
            };
            attendanceRecords.push(record);
            try {
                await apiPost('attendance', record);
                await loadDataFromAPI();
                loadTodayAttendance();
                loadEmployeeInfoView();
                showStatus(`Recorded as ${getLeaveTypeLabel(leaveType)}`, 'success');
            } catch (error) {
                showStatus('Error saving attendance: ' + error.message, 'error');
            }
        }
        return;
    }
    
    const now = getPakistanTime();
    const currentTime = formatPakistanTime(now);
    const dateTime = now.toISOString();
    
    // Find existing record
    let record = attendanceRecords.find(r => 
        r.employeeId === employeeId && 
        r.date === date
    );
    
    if (record && record.checkOut) {
        showStatus('Already checked out for this date', 'error');
        return;
    }
    
    if (record) {
        // Update existing record
        record.checkOut = currentTime;
        record.checkOutDateTime = dateTime;
        record.tasksSummary = tasksSummary || '';
        if (!record.leaveType) {
            record.leaveType = leaveType || 'normal';
        }
        
        // Calculate work hours
        if (record.checkIn) {
            const [inHour, inMin] = record.checkIn.split(':').map(Number);
            const [outHour, outMin] = currentTime.split(':').map(Number);
            const inMinutes = inHour * 60 + inMin;
            const outMinutes = outHour * 60 + outMin;
            record.workHours = (outMinutes - inMinutes) / 60;
            
            // For half leave, expected hours is half
            const expectedHours = record.leaveType === 'half-leave' 
                ? employee.workHoursPerDay / 2 
                : employee.workHoursPerDay;
            
            record.isEarlyLeave = record.workHours < expectedHours;
            record.shortHours = record.isEarlyLeave ? expectedHours - record.workHours : 0;
        }
    } else {
        // Create new record with only check-out
        record = {
            employeeId,
            employeeName: employee.name,
            date,
            checkOut: currentTime,
            checkOutDateTime: dateTime,
            leaveType: leaveType || 'normal',
            tasksSummary: tasksSummary || ''
        };
        attendanceRecords.push(record);
    }
    
    try {
        await apiPost('attendance', record);
        await loadDataFromAPI();
        loadTodayAttendance();
        loadEmployeeInfoView();
        showStatus(`Checked out at ${currentTime} - ${getLeaveTypeLabel(record.leaveType)}`, 'success');
    } catch (error) {
        showStatus('Error saving attendance: ' + error.message, 'error');
    }
}

function getLeaveTypeLabel(leaveType) {
    const labels = {
        'normal': 'Normal',
        'half-leave': 'Half Leave',
        'work-from-home': 'Work From Home',
        'approved-off': 'Approved Off',
        'unapproved-off': 'Unapproved Off'
    };
    return labels[leaveType] || 'Normal';
}

function loadTodayAttendance() {
    const date = document.getElementById('attendanceDate').value;
    const todayAttendance = document.getElementById('todayAttendance');
    
    const records = attendanceRecords.filter(record => record.date === date);
    
    if (records.length === 0) {
        todayAttendance.innerHTML = '<div class="empty-state">No attendance records for this date</div>';
        return;
    }
    
    // Show all records publicly - no filtering
    const displayRecords = records;
    
    todayAttendance.innerHTML = displayRecords.map(record => {
        const employee = employees.find(emp => emp.id === record.employeeId);
        let status = 'partial';
        let statusText = 'Partial';
        const leaveType = record.leaveType || 'normal';
        
        if (record.isFullDayOff) {
            status = leaveType === 'approved-off' ? 'present' : 'absent';
            statusText = getLeaveTypeLabel(leaveType);
        } else if (record.checkIn && record.checkOut) {
            if (record.isLate || record.isEarlyLeave) {
                status = 'late';
                statusText = 'Late/Early Leave';
            } else {
                status = 'present';
                statusText = 'Present';
            }
        } else if (record.checkIn) {
            status = 'partial';
            statusText = 'Checked In';
        } else if (record.checkOut) {
            status = 'partial';
            statusText = 'Checked Out';
        }
        
        const leaveTypeBadge = leaveType !== 'normal' 
            ? `<span class="leave-type-badge ${leaveType}">${getLeaveTypeLabel(leaveType)}</span>`
            : '';
        
        const tasksDisplay = record.tasksSummary 
            ? `<div style="margin-top: 8px;"><strong>Tasks:</strong> ${record.tasksSummary.substring(0, 50)}${record.tasksSummary.length > 50 ? '...' : ''}</div>`
            : '';
        
        // Show task button to everyone (not just admin)
        const tasksButton = record.tasksSummary
            ? `<button class="btn btn-secondary" style="padding: 4px 8px; font-size: 0.85em; margin-top: 8px;" onclick="showTaskView('${record.tasksSummary.replace(/'/g, "\\'")}', '${record.employeeName}', '${record.date}')">View Full Tasks</button>`
            : '';
        
        const adminActions = isAdmin
            ? `<div class="record-actions">
                <button class="btn btn-primary" style="padding: 4px 8px; font-size: 0.85em;" onclick="showEditRecordModal('${record.employeeId}', '${record.date}')">Edit</button>
                <button class="btn btn-danger" style="padding: 4px 8px; font-size: 0.85em;" onclick="deleteRecord('${record.employeeId}', '${record.date}')">Delete</button>
               </div>`
            : '';
        
        return `
            <div class="attendance-record">
                <div class="info">
                    <strong>${record.employeeName}</strong> (${record.employeeId}) ${leaveTypeBadge}
                    ${record.checkIn ? `<div>Check-in: <span class="time">${record.checkIn}</span>${record.isLate ? ` <span class="status late">Late by ${record.lateMinutes} min</span>` : ''}</div>` : ''}
                    ${record.checkOut ? `<div>Check-out: <span class="time">${record.checkOut}</span>${record.isEarlyLeave ? ` <span class="status late">Early by ${record.shortHours ? record.shortHours.toFixed(2) : 0} hrs</span>` : ''}</div>` : ''}
                    ${record.workHours ? `<div>Work Hours: <span class="time">${record.workHours.toFixed(2)} hrs</span></div>` : ''}
                    ${record.isFullDayOff ? `<div><strong>Full Day Off</strong></div>` : ''}
                    ${tasksDisplay}
                    ${tasksButton}
                    ${adminActions}
                </div>
                <span class="status ${status}">${statusText}</span>
            </div>
        `;
    }).join('');
}

// Employee view of their own attendance history
function viewMyAttendanceHistory() {
    const employeeId = document.getElementById('myHistoryEmployee').value;
    const month = document.getElementById('myHistoryMonth').value;
    const historyDiv = document.getElementById('myAttendanceHistory');
    
    if (!employeeId || !month) {
        alert('Please select your employee ID and month');
        return;
    }
    
    let records = attendanceRecords.filter(record => {
        const recordMonth = record.date.slice(0, 7);
        return record.employeeId === employeeId && recordMonth === month;
    });
    
    if (records.length === 0) {
        historyDiv.innerHTML = '<div class="empty-state">No attendance records found for this period</div>';
        return;
    }
    
    // Sort by date
    records.sort((a, b) => a.date.localeCompare(b.date));
    
    const tableRows = records.map(record => {
        let status = 'Absent';
        const leaveType = record.leaveType || 'normal';
        
        if (record.isFullDayOff) {
            status = leaveType === 'approved-off' ? 'Approved Off' : 'Unapproved Off';
        } else if (record.checkIn && record.checkOut) {
            status = record.isLate || record.isEarlyLeave ? 'Late/Early' : 'Present';
        } else if (record.checkIn || record.checkOut) {
            status = 'Partial';
        }
        
        const leaveTypeDisplay = leaveType !== 'normal' 
            ? `<span class="leave-type-badge ${leaveType}">${getLeaveTypeLabel(leaveType)}</span>`
            : '-';
        
        const tasksDisplay = record.tasksSummary 
            ? `<button class="btn btn-secondary" style="padding: 4px 8px; font-size: 0.85em;" onclick="showTaskView('${record.tasksSummary.replace(/'/g, "\\'")}', '${record.employeeName}', '${record.date}')">View</button>`
            : '-';
        
        return `
            <tr>
                <td>${record.date}</td>
                <td>${record.checkIn || '-'}</td>
                <td>${record.checkOut || '-'}</td>
                <td>${record.workHours ? record.workHours.toFixed(2) + ' hrs' : '-'}</td>
                <td>${leaveTypeDisplay}</td>
                <td><span class="status ${status.toLowerCase().replace('/', '-').replace(' ', '-')}">${status}</span></td>
                <td>${tasksDisplay}</td>
            </tr>
        `;
    }).join('');
    
    // Calculate summary statistics
    const totalDays = records.length;
    const presentDays = records.filter(r => r.checkIn && r.checkOut && !r.isFullDayOff).length;
    const absentDays = records.filter(r => !r.checkIn && !r.checkOut && !r.isFullDayOff).length;
    const approvedOffDays = records.filter(r => r.leaveType === 'approved-off').length;
    const unapprovedOffDays = records.filter(r => r.leaveType === 'unapproved-off').length;
    const totalWorkHours = records.reduce((sum, r) => sum + (r.workHours || 0), 0);
    
    historyDiv.innerHTML = `
        <h3>My Attendance History - ${new Date(month + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
        <div style="margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 8px;">
            <h4>Summary</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-top: 10px;">
                <div><strong>Total Days:</strong> ${totalDays}</div>
                <div><strong>Present:</strong> ${presentDays}</div>
                <div><strong>Absent:</strong> ${absentDays}</div>
                <div><strong>Approved Off:</strong> ${approvedOffDays}</div>
                <div><strong>Unapproved Off:</strong> ${unapprovedOffDays}</div>
                <div><strong>Total Work Hours:</strong> ${totalWorkHours.toFixed(2)} hrs</div>
            </div>
        </div>
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Check-in</th>
                    <th>Check-out</th>
                    <th>Work Hours</th>
                    <th>Leave Type</th>
                    <th>Status</th>
                    <th>Tasks</th>
                </tr>
            </thead>
            <tbody>
                ${tableRows}
            </tbody>
        </table>
    `;
}

// View all records for an employee (public view)
function viewAllMyRecords() {
    const employeeId = document.getElementById('allRecordsEmployee').value;
    const filterType = document.querySelector('input[name="recordFilter"]:checked').value;
    const recordsDiv = document.getElementById('allRecordsView');
    
    if (!employeeId) {
        alert('Please select your employee ID');
        return;
    }
    
    let records = attendanceRecords.filter(record => record.employeeId === employeeId);
    
    if (filterType === 'today') {
        const today = getPakistanDate();
        records = records.filter(record => record.date === today);
    }
    
    // Sort by date (newest first)
    records.sort((a, b) => b.date.localeCompare(a.date));
    
    if (records.length === 0) {
        recordsDiv.innerHTML = `<div class="empty-state">No attendance records found${filterType === 'today' ? ' for today' : ''}</div>`;
        return;
    }
    
    const employee = employees.find(emp => emp.id === employeeId);
    const tableRows = records.map(record => {
        let status = 'Absent';
        const leaveType = record.leaveType || 'normal';
        
        if (record.isFullDayOff) {
            status = leaveType === 'approved-off' ? 'Approved Off' : 'Unapproved Off';
        } else if (record.checkIn && record.checkOut) {
            status = record.isLate || record.isEarlyLeave ? 'Late/Early' : 'Present';
        } else if (record.checkIn || record.checkOut) {
            status = 'Partial';
        }
        
        const leaveTypeDisplay = leaveType !== 'normal' 
            ? `<span class="leave-type-badge ${leaveType}">${getLeaveTypeLabel(leaveType)}</span>`
            : '-';
        
        const tasksDisplay = record.tasksSummary 
            ? `<button class="btn btn-secondary" style="padding: 4px 8px; font-size: 0.85em;" onclick="showTaskView('${record.tasksSummary.replace(/'/g, "\\'")}', '${record.employeeName}', '${record.date}')">View</button>`
            : '-';
        
        // Format date nicely
        const dateObj = new Date(record.date + 'T00:00:00');
        const formattedDate = dateObj.toLocaleDateString('en-US', { 
            weekday: 'short', 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric',
            timeZone: TIMEZONE
        });
        
        return `
            <tr>
                <td>${formattedDate}<br><small style="color: #666;">${record.date}</small></td>
                <td>${record.checkIn || '-'}</td>
                <td>${record.checkOut || '-'}</td>
                <td>${record.workHours ? record.workHours.toFixed(2) + ' hrs' : '-'}</td>
                <td>${leaveTypeDisplay}</td>
                <td><span class="status ${status.toLowerCase().replace('/', '-').replace(' ', '-')}">${status}</span></td>
                <td>${tasksDisplay}</td>
            </tr>
        `;
    }).join('');
    
    // Calculate summary statistics
    const totalDays = records.length;
    const presentDays = records.filter(r => r.checkIn && r.checkOut && !r.isFullDayOff).length;
    const absentDays = records.filter(r => !r.checkIn && !r.checkOut && !r.isFullDayOff).length;
    const approvedOffDays = records.filter(r => r.leaveType === 'approved-off').length;
    const unapprovedOffDays = records.filter(r => r.leaveType === 'unapproved-off').length;
    const totalWorkHours = records.reduce((sum, r) => sum + (r.workHours || 0), 0);
    
    recordsDiv.innerHTML = `
        <h3>${employee ? employee.name : 'Employee'} - ${filterType === 'today' ? "Today's Records" : 'All Records'}</h3>
        <div style="margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 8px;">
            <h4>Summary</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-top: 10px;">
                <div><strong>Total Records:</strong> ${totalDays}</div>
                <div><strong>Present:</strong> ${presentDays}</div>
                <div><strong>Absent:</strong> ${absentDays}</div>
                <div><strong>Approved Off:</strong> ${approvedOffDays}</div>
                <div><strong>Unapproved Off:</strong> ${unapprovedOffDays}</div>
                <div><strong>Total Work Hours:</strong> ${totalWorkHours.toFixed(2)} hrs</div>
            </div>
        </div>
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Check-in</th>
                    <th>Check-out</th>
                    <th>Work Hours</th>
                    <th>Leave Type</th>
                    <th>Status</th>
                    <th>Tasks</th>
                </tr>
            </thead>
            <tbody>
                ${tableRows}
            </tbody>
        </table>
    `;
}

async function viewHistory() {
    if (!isAdmin) {
        alert('Only admin can view attendance history');
        return;
    }
    
    const employeeId = document.getElementById('historyEmployee').value;
    const month = document.getElementById('historyMonth').value;
    const historyDiv = document.getElementById('attendanceHistory');
    
    let records = attendanceRecords.filter(record => {
        const recordMonth = record.date.slice(0, 7);
        return recordMonth === month && (!employeeId || record.employeeId === employeeId);
    });
    
    if (records.length === 0) {
        historyDiv.innerHTML = '<div class="empty-state">No attendance records found for this period</div>';
        return;
    }
    
    // Sort by date
    records.sort((a, b) => a.date.localeCompare(b.date));
    
    const tableRows = records.map(record => {
        const employee = employees.find(emp => emp.id === record.employeeId);
        let status = 'Absent';
        const leaveType = record.leaveType || 'normal';
        
        if (record.isFullDayOff) {
            status = leaveType === 'approved-off' ? 'Approved Off' : 'Unapproved Off';
        } else if (record.checkIn && record.checkOut) {
            status = record.isLate || record.isEarlyLeave ? 'Late/Early' : 'Present';
        } else if (record.checkIn || record.checkOut) {
            status = 'Partial';
        }
        
        const leaveTypeDisplay = leaveType !== 'normal' 
            ? `<span class="leave-type-badge ${leaveType}">${getLeaveTypeLabel(leaveType)}</span>`
            : '-';
        
        const tasksDisplay = record.tasksSummary 
            ? `<button class="btn btn-secondary" style="padding: 4px 8px; font-size: 0.85em;" onclick="showTaskView('${record.tasksSummary.replace(/'/g, "\\'")}', '${record.employeeName}', '${record.date}')">View</button>`
            : '-';
        
        return `
            <tr>
                <td>${record.date}</td>
                <td>${record.employeeName}</td>
                <td>${record.checkIn || '-'}</td>
                <td>${record.checkOut || '-'}</td>
                <td>${record.workHours ? record.workHours.toFixed(2) + ' hrs' : '-'}</td>
                <td>${leaveTypeDisplay}</td>
                <td><span class="status ${status.toLowerCase().replace('/', '-').replace(' ', '-')}">${status}</span></td>
                <td>${tasksDisplay}</td>
            </tr>
        `;
    }).join('');
    
    historyDiv.innerHTML = `
        <h3>Attendance History - ${new Date(month + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Employee</th>
                    <th>Check-in</th>
                    <th>Check-out</th>
                    <th>Work Hours</th>
                    <th>Leave Type</th>
                    <th>Status</th>
                    <th>Tasks / Work Done</th>
                </tr>
            </thead>
            <tbody>
                ${tableRows}
            </tbody>
        </table>
    `;
}

// ============================================
// Salary Calculation Functions
// ============================================
async function calculateSalary() {
    if (!isAdmin) {
        alert('Only admin can calculate salary deductions');
        return;
    }
    
    if (!currentAdminPin) {
        alert('Please login as admin first');
        return;
    }
    
    const employeeId = document.getElementById('salaryEmployee').value;
    const month = document.getElementById('salaryMonth').value;
    const deductionRate = parseFloat(document.getElementById('deductionRate').value) || 1.25;
    
    if (!employeeId) {
        alert('Please select an employee');
        return;
    }
    
    const employee = employees.find(emp => emp.id === employeeId);
    if (!employee) {
        alert('Employee not found');
        return;
    }
    
    // Decrypt salary
    let monthlySalary = 0;
    if (employee.monthlySalary && typeof employee.monthlySalary === 'string' && employee.monthlySalary.length > 20) {
        const decrypted = await decryptText(employee.monthlySalary, currentAdminPin);
        monthlySalary = decrypted !== '***' ? parseFloat(decrypted) : 0;
    } else {
        monthlySalary = parseFloat(employee.monthlySalary) || 0;
    }
    
    if (!monthlySalary) {
        alert('Unable to decrypt salary. Please check admin PIN.');
        return;
    }
    
    // Get all records for the month
    const monthRecords = attendanceRecords.filter(record => {
        const recordMonth = record.date.slice(0, 7);
        return record.employeeId === employeeId && recordMonth === month;
    });
    
    // Calculate working days in the month (5.5 days per week)
    const [year, monthNum] = month.split('-').map(Number);
    const daysInMonth = new Date(year, monthNum, 0).getDate();
    
    // Calculate working days: 5.5 days per week
    // Get number of weeks in the month
    const firstDay = new Date(year, monthNum - 1, 1);
    const lastDay = new Date(year, monthNum, 0);
    const daysInWeek = 7;
    const workingDaysPerWeek = 5.5;
    const weeksInMonth = daysInMonth / daysInWeek;
    const totalWorkingDays = Math.round(weeksInMonth * workingDaysPerWeek * 10) / 10; // Round to 1 decimal
    
    // Calculate deductions
    let totalDeduction = 0;
    let absentDays = 0;
    let lateMinutes = 0;
    let shortHours = 0;
    let presentDays = 0;
    let partialDays = 0;
    
    // Get all dates in the month
    const allDates = [];
    for (let day = 1; day <= daysInMonth; day++) {
        const date = `${month}-${String(day).padStart(2, '0')}`;
        allDates.push(date);
    }
    
    allDates.forEach(date => {
        const record = monthRecords.find(r => r.date === date);
        const leaveType = record?.leaveType || 'normal';
        
        if (!record) {
            // Absent
            absentDays++;
            totalDeduction += monthlySalary / totalWorkingDays;
        } else if (record.isFullDayOff) {
            // Full day off
            if (leaveType === 'approved-off') {
                presentDays++; // Approved off doesn't count as absent
                // No deduction for approved off
            } else if (leaveType === 'unapproved-off') {
                absentDays++;
                totalDeduction += monthlySalary / totalWorkingDays; // Full deduction for unapproved off
            }
        } else if (leaveType === 'work-from-home') {
            // Work from home - treated as normal attendance
            presentDays++;
            if (record.isLate) {
                lateMinutes += record.lateMinutes || 0;
                const lateDeduction = (record.lateMinutes / (employee.workHoursPerDay * 60)) * (monthlySalary / totalWorkingDays) * (deductionRate / 100);
                totalDeduction += lateDeduction;
            }
            if (record.isEarlyLeave) {
                shortHours += record.shortHours || 0;
                const shortDeduction = (record.shortHours / employee.workHoursPerDay) * (monthlySalary / totalWorkingDays) * (deductionRate / 100);
                totalDeduction += shortDeduction;
            }
        } else if (leaveType === 'half-leave') {
            // Half leave - deduct half day
            presentDays++;
            partialDays++;
            totalDeduction += (monthlySalary / totalWorkingDays) * 0.5;
            if (record.isLate) {
                lateMinutes += record.lateMinutes || 0;
                const lateDeduction = (record.lateMinutes / (employee.workHoursPerDay * 60)) * (monthlySalary / totalWorkingDays) * (deductionRate / 100);
                totalDeduction += lateDeduction;
            }
        } else if (record.checkIn && record.checkOut) {
            // Present or late/early leave (normal)
            presentDays++;
            if (record.isLate) {
                lateMinutes += record.lateMinutes || 0;
                const lateDeduction = (record.lateMinutes / (employee.workHoursPerDay * 60)) * (monthlySalary / totalWorkingDays) * (deductionRate / 100);
                totalDeduction += lateDeduction;
            }
            if (record.isEarlyLeave) {
                shortHours += record.shortHours || 0;
                const shortDeduction = (record.shortHours / employee.workHoursPerDay) * (monthlySalary / totalWorkingDays) * (deductionRate / 100);
                totalDeduction += shortDeduction;
            }
        } else {
            // Partial (only check-in or only check-out)
            partialDays++;
            totalDeduction += (monthlySalary / totalWorkingDays) * 0.5;
        }
    });
    
    // Calculate performance-based deduction
    const monthTasks = tasks.filter(task => {
        const taskMonth = task.dueDate.slice(0, 7);
        return task.employeeId === employeeId && taskMonth === month;
    });
    
    let performanceDeduction = 0;
    let performanceScore = 100;
    
    if (monthTasks.length > 0) {
        const completedTasks = monthTasks.filter(t => t.status === 'completed').length;
        const overdueTasks = monthTasks.filter(t => 
            t.status === 'pending' && new Date(t.dueDate + 'T00:00:00') < getPakistanTime()
        ).length;
        
        const completionRate = (completedTasks / monthTasks.length) * 100;
        performanceScore = completionRate - (overdueTasks * 5);
        performanceScore = Math.max(0, Math.min(100, performanceScore));
        
        // Deduct 1% of salary for every 10 points below 100
        const performancePenalty = (100 - performanceScore) / 10;
        performanceDeduction = (monthlySalary * performancePenalty) / 100;
    }
    
    const totalDeductionWithPerformance = totalDeduction + performanceDeduction;
    const finalSalary = monthlySalary - totalDeductionWithPerformance;
    const deductionPercentage = (totalDeductionWithPerformance / monthlySalary) * 100;
    
    // Encrypt sensitive values for storage (optional - can store in memory only)
    const salaryDiv = document.getElementById('salaryCalculation');
    salaryDiv.innerHTML = `
        <div class="salary-summary">
            <h3>Salary Calculation for ${employee.name} (${employee.id})</h3>
            <div class="summary-item">
                <span class="summary-label">Month:</span>
                <span class="summary-value">${new Date(month + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Monthly Salary:</span>
                <span class="summary-value">₹${monthlySalary.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Total Days in Month:</span>
                <span class="summary-value">${daysInMonth}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Working Days (5.5/week):</span>
                <span class="summary-value">${totalWorkingDays}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Present Days:</span>
                <span class="summary-value">${presentDays}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Absent Days:</span>
                <span class="summary-value">${absentDays}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Partial Days:</span>
                <span class="summary-value">${partialDays}</span>
            </div>
            ${lateMinutes > 0 ? `
            <div class="summary-item">
                <span class="summary-label">Total Late Minutes:</span>
                <span class="summary-value">${lateMinutes} min</span>
            </div>
            ` : ''}
            ${shortHours > 0 ? `
            <div class="summary-item">
                <span class="summary-label">Total Short Hours:</span>
                <span class="summary-value">${shortHours.toFixed(2)} hrs</span>
            </div>
            ` : ''}
            ${monthTasks.length > 0 ? `
            <div class="summary-item">
                <span class="summary-label">Performance Score:</span>
                <span class="summary-value">${performanceScore.toFixed(1)}/100</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Performance Deduction:</span>
                <span class="summary-value">₹${performanceDeduction.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
            </div>
            ` : ''}
            <div class="summary-item">
                <span class="summary-label">Total Deduction:</span>
                <span class="summary-value">₹${totalDeductionWithPerformance.toLocaleString('en-IN', {minimumFractionDigits: 2})} (${deductionPercentage.toFixed(2)}%)</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Final Salary:</span>
                <span class="summary-value">₹${finalSalary.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
            </div>
        </div>
    `;
}

// ============================================
// Task Management Functions
// ============================================
function initializeTaskManagementModal() {
    const taskModalAdmin = document.getElementById('taskModalAdmin');
    const closeTaskAdmin = document.querySelector('.close-task-admin');
    const cancelTaskBtn = document.getElementById('cancelTaskBtn');
    
    if (!taskModalAdmin) return;
    
    closeTaskAdmin.addEventListener('click', () => {
        taskModalAdmin.classList.remove('show');
        resetTaskForm();
    });
    
    cancelTaskBtn.addEventListener('click', () => {
        taskModalAdmin.classList.remove('show');
        resetTaskForm();
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === taskModalAdmin) {
            taskModalAdmin.classList.remove('show');
            resetTaskForm();
        }
    });
}

function showAddTaskModal() {
    if (!isAdmin) {
        alert('Only admin can add tasks');
        return;
    }
    
    const taskModalAdmin = document.getElementById('taskModalAdmin');
    const taskModalTitle = document.getElementById('taskModalTitle');
    const taskFormEmployee = document.getElementById('taskFormEmployee');
    
    taskModalTitle.textContent = 'Add New Task';
    taskFormEmployee.innerHTML = '<option value="">-- Select Employee --</option>';
    
    employees.forEach(emp => {
        const option = document.createElement('option');
        option.value = emp.id;
        option.textContent = `${emp.name} (${emp.id})`;
        taskFormEmployee.appendChild(option);
    });
    
    resetTaskForm();
    taskModalAdmin.classList.add('show');
}

function resetTaskForm() {
    document.getElementById('taskFormEmployee').value = '';
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskDescription').value = '';
    document.getElementById('taskDueDate').value = '';
    document.getElementById('taskPriority').value = 'medium';
}

async function saveTask(e) {
    e.preventDefault();
    
    if (!isAdmin) {
        alert('Only admin can add tasks');
        return;
    }
    
    const employeeId = document.getElementById('taskFormEmployee').value;
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    const dueDate = document.getElementById('taskDueDate').value;
    const priority = document.getElementById('taskPriority').value;
    
    if (!employeeId || !title || !dueDate) {
        alert('Please fill in all required fields');
        return;
    }
    
    const employee = employees.find(emp => emp.id === employeeId);
    if (!employee) {
        alert('Employee not found');
        return;
    }
    
    const task = {
        id: Date.now().toString(),
        employeeId,
        employeeName: employee.name,
        title,
        description,
        dueDate,
        priority,
        status: 'pending',
        createdAt: getPakistanTime().toISOString(),
        completedAt: null
    };
    
    try {
        await apiPost('tasks', task);
        await loadDataFromAPI();
        document.getElementById('taskModalAdmin').classList.remove('show');
        resetTaskForm();
        showStatus('Task added successfully', 'success');
        
        // Refresh task list if viewing
        const taskEmployee = document.getElementById('taskEmployee').value;
        const taskMonth = document.getElementById('taskMonth').value;
        if (taskEmployee && taskMonth) {
            viewTasks();
        }
    } catch (error) {
        alert('Error adding task: ' + error.message);
    }
}

function viewTasks() {
    if (!isAdmin) {
        alert('Only admin can view tasks');
        return;
    }
    
    const employeeId = document.getElementById('taskEmployee').value;
    const month = document.getElementById('taskMonth').value;
    const tasksList = document.getElementById('tasksList');
    
    if (!employeeId || !month) {
        alert('Please select employee and month');
        return;
    }
    
    // Filter tasks for the selected employee and month
    const monthTasks = tasks.filter(task => {
        const taskMonth = task.dueDate.slice(0, 7);
        return task.employeeId === employeeId && taskMonth === month;
    });
    
    if (monthTasks.length === 0) {
        tasksList.innerHTML = '<div class="empty-state">No tasks found for this period</div>';
        calculatePerformance(employeeId, month, []);
        return;
    }
    
    // Sort by due date
    monthTasks.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    
    tasksList.innerHTML = monthTasks.map(task => {
        const pakNow = getPakistanTime();
        const taskDueDate = new Date(task.dueDate + 'T00:00:00');
        const isOverdue = task.status === 'pending' && taskDueDate < pakNow;
        const statusClass = task.status === 'completed' ? 'completed' : (isOverdue ? 'overdue' : 'pending');
        
        return `
            <div class="task-item ${task.status === 'completed' ? 'completed' : ''}">
                <div class="task-item-header">
                    <div class="task-item-title">${task.title}</div>
                    <div class="task-item-actions">
                        ${task.status === 'pending' 
                            ? `<button class="btn btn-success" style="padding: 4px 12px; font-size: 0.85em;" onclick="markTaskDone('${task.id}')">Mark Done</button>`
                            : `<span class="task-status completed">Completed</span>`
                        }
                        <button class="btn btn-danger" style="padding: 4px 12px; font-size: 0.85em;" onclick="deleteTask('${task.id}')">Delete</button>
                    </div>
                </div>
                <div class="task-item-meta">
                    <span><strong>Due:</strong> ${new Date(task.dueDate + 'T00:00:00').toLocaleDateString('en-US', { timeZone: TIMEZONE })}</span>
                    <span class="task-priority ${task.priority}">${task.priority.toUpperCase()}</span>
                    <span class="task-status ${statusClass}">${task.status === 'completed' ? 'Completed' : (isOverdue ? 'Overdue' : 'Pending')}</span>
                </div>
                ${task.description ? `<p style="margin-top: 10px; color: #666;">${task.description}</p>` : ''}
                ${task.status === 'completed' && task.completedAt 
                    ? `<p style="margin-top: 5px; font-size: 0.85em; color: #155724;">Completed on: ${new Date(task.completedAt).toLocaleDateString('en-US', { timeZone: TIMEZONE })}</p>`
                    : ''
                }
            </div>
        `;
    }).join('');
    
    // Calculate and display performance
    calculatePerformance(employeeId, month, monthTasks);
}

async function markTaskDone(taskId) {
    if (!isAdmin) {
        alert('Only admin can mark tasks as done');
        return;
    }
    
    try {
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            await apiPut(`tasks/${taskId}`, {
                ...task,
                status: 'completed',
                completedAt: getPakistanTime().toISOString()
            });
            await loadDataFromAPI();
            
            // Refresh task list
            const taskEmployee = document.getElementById('taskEmployee').value;
            const taskMonth = document.getElementById('taskMonth').value;
            if (taskEmployee && taskMonth) {
                viewTasks();
            }
            showStatus('Task marked as completed', 'success');
        }
    } catch (error) {
        alert('Error updating task: ' + error.message);
    }
}

async function deleteTask(taskId) {
    if (!isAdmin) {
        alert('Only admin can delete tasks');
        return;
    }
    
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }
    
    try {
        await apiDelete(`tasks/${taskId}`);
        await loadDataFromAPI();
        
        // Refresh task list
        const taskEmployee = document.getElementById('taskEmployee').value;
        const taskMonth = document.getElementById('taskMonth').value;
        if (taskEmployee && taskMonth) {
            viewTasks();
        }
        showStatus('Task deleted successfully', 'success');
    } catch (error) {
        alert('Error deleting task: ' + error.message);
    }
}

function calculatePerformance(employeeId, month, monthTasks) {
    if (monthTasks.length === 0) {
        return;
    }
    
    const totalTasks = monthTasks.length;
    const completedTasks = monthTasks.filter(t => t.status === 'completed').length;
    const pendingTasks = totalTasks - completedTasks;
    const pakNow = getPakistanTime();
    const overdueTasks = monthTasks.filter(t => 
        t.status === 'pending' && new Date(t.dueDate + 'T00:00:00') < pakNow
    ).length;
    
    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
    const performanceScore = completionRate - (overdueTasks * 5); // Deduct 5 points per overdue task
    const finalScore = Math.max(0, Math.min(100, performanceScore)); // Clamp between 0-100
    
    const performanceHTML = `
        <div class="performance-summary">
            <h3>Monthly Performance Summary</h3>
            <div class="performance-item">
                <span>Total Tasks:</span>
                <span>${totalTasks}</span>
            </div>
            <div class="performance-item">
                <span>Completed Tasks:</span>
                <span>${completedTasks}</span>
            </div>
            <div class="performance-item">
                <span>Pending Tasks:</span>
                <span>${pendingTasks}</span>
            </div>
            <div class="performance-item">
                <span>Overdue Tasks:</span>
                <span>${overdueTasks}</span>
            </div>
            <div class="performance-item">
                <span>Completion Rate:</span>
                <span>${completionRate.toFixed(1)}%</span>
            </div>
            <div class="performance-item">
                <span>Performance Score:</span>
                <span>${finalScore.toFixed(1)}/100</span>
            </div>
        </div>
    `;
    
    const tasksList = document.getElementById('tasksList');
    tasksList.innerHTML += performanceHTML;
}

// Make functions globally accessible
window.markTaskDone = markTaskDone;
window.deleteTask = deleteTask;

// saveTasks function removed - using API calls instead

// ============================================
// Export Functions
// ============================================
async function exportDataAsJSON() {
    if (!isAdmin || !currentAdminPin) {
        alert('Please login as admin first');
        return;
    }
    
    // Decrypt all sensitive data
    const decryptedEmployees = await Promise.all(employees.map(async (emp) => {
        let decryptedSalary = '***';
        if (emp.monthlySalary && typeof emp.monthlySalary === 'string' && emp.monthlySalary.length > 20) {
            decryptedSalary = await decryptText(emp.monthlySalary, currentAdminPin);
        } else {
            decryptedSalary = emp.monthlySalary;
        }
        
        return {
            ...emp,
            monthlySalary: decryptedSalary !== '***' ? parseFloat(decryptedSalary) : null
        };
    }));
    
    const exportData = {
        exportDate: getPakistanTime().toISOString(),
        employees: decryptedEmployees,
        attendanceRecords: attendanceRecords
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance_backup_${getPakistanDate()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    showStatus('Data exported successfully as JSON', 'success');
}

async function exportDataAsCSV() {
    if (!isAdmin || !currentAdminPin) {
        alert('Please login as admin first');
        return;
    }
    
    // Create CSV header
    let csv = 'Date,Employee ID,Employee Name,Check-in,Check-out,Work Hours,Status,Late Minutes,Short Hours,Tasks Summary\n';
    
    // Add attendance records
    for (const record of attendanceRecords) {
        let status = 'Absent';
        if (record.checkIn && record.checkOut) {
            status = record.isLate || record.isEarlyLeave ? 'Late/Early' : 'Present';
        } else if (record.checkIn || record.checkOut) {
            status = 'Partial';
        }
        
        const tasks = (record.tasksSummary || '').replace(/"/g, '""'); // Escape quotes
        csv += `"${record.date}","${record.employeeId}","${record.employeeName}","${record.checkIn || ''}","${record.checkOut || ''}","${record.workHours || ''}","${status}","${record.lateMinutes || 0}","${record.shortHours || 0}","${tasks}"\n`;
    }
    
    const dataBlob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance_backup_${getPakistanDate()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    
    showStatus('Data exported successfully as CSV', 'success');
}

// ============================================
// Utility Functions
// ============================================
function showStatus(message, type) {
    const statusDiv = document.getElementById('attendanceStatus');
    statusDiv.textContent = message;
    statusDiv.className = `attendance-status ${type}`;
    
    setTimeout(() => {
        statusDiv.textContent = '';
        statusDiv.className = 'attendance-status';
    }, 5000);
}

// Save functions replaced with API calls - data is saved automatically via API
async function saveEmployees() {
    // Data is saved via API calls in individual functions
    await loadDataFromAPI();
}

async function saveAttendance() {
    // Data is saved via API calls in individual functions
    await loadDataFromAPI();
}
