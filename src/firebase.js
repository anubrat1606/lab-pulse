import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set, get, child, onValue, push, update, remove, runTransaction, onDisconnect } from 'firebase/database';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';

const firebaseConfig = {
    apiKey: "AIzaSyBXYCyp0zBMvjBGEkDxnbhnIutWl2TLGL4",
    authDomain: "nmims-labpulse.firebaseapp.com",
    projectId: "nmims-labpulse",
    storageBucket: "nmims-labpulse.firebasestorage.app",
    messagingSenderId: "1020040447173",
    appId: "1:1020040447173:web:5bb211e111535d698e5cac",
    measurementId: "G-7YEQVNNBBM",
    databaseURL: "https://nmims-labpulse-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const storage = getStorage(app);

// Database helpers
export { ref, set, get, child, onValue, push, update, remove, runTransaction, onDisconnect };
export { storageRef, uploadBytes, getDownloadURL };

// ==================== FACULTY FUNCTIONS ====================

export const createFaculty = async (facultyId, data) => {
    await set(ref(db, `faculty/${facultyId}`), {
        ...data,
        createdAt: Date.now()
    });
};

export const getFaculty = async (facultyId) => {
    const snapshot = await get(child(ref(db), `faculty/${facultyId}`));
    return snapshot.exists() ? snapshot.val() : null;
};

export const updateFaculty = async (facultyId, data) => {
    await update(ref(db, `faculty/${facultyId}`), data);
};

// ==================== SESSION MANAGEMENT ====================

// Create a unique session token
const generateSessionToken = () => {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Create active session for user
export const createActiveSession = async (userId, userType) => {
    const sessionToken = generateSessionToken();
    const sessionData = {
        userId,
        userType,
        sessionToken,
        loginTime: Date.now(),
        lastActive: Date.now()
    };
    
    console.log('Creating session for:', userId, 'with token:', sessionToken);
    const sessionRef = ref(db, `activeSessions/${userId}`);
    await set(sessionRef, sessionData);
    
    // Setup automatic cleanup on disconnect (optional - helps with browser crashes)
    // Note: This will be cancelled if user logs out normally
    const disconnectRef = onDisconnect(sessionRef);
    await disconnectRef.remove();
    
    return sessionToken;
};

// Check if user already has an active session (with auto-cleanup of stale sessions)
export const checkActiveSession = async (userId) => {
    console.log('Checking active session for:', userId);
    const snapshot = await get(child(ref(db), `activeSessions/${userId}`));
    
    if (!snapshot.exists()) {
        console.log('No active session found');
        return null;
    }
    
    const sessionData = snapshot.val();
    const now = Date.now();
    const sessionAge = now - sessionData.lastActive;
    
    console.log('Session found, age:', sessionAge, 'ms');
    
    // Auto-cleanup sessions older than 30 minutes (1800000ms)
    // This prevents stale sessions from blocking login while allowing normal usage
    if (sessionAge > 1800000) {
        console.log('Session is stale, removing...');
        await remove(ref(db, `activeSessions/${userId}`));
        return null;
    }
    
    console.log('Active session exists, blocking login');
    return sessionData;
};

// Update session activity timestamp
export const updateSessionActivity = async (userId) => {
    try {
        await update(ref(db, `activeSessions/${userId}`), {
            lastActive: Date.now()
        });
    } catch (err) {
        console.error('Error updating session activity:', err);
    }
};

// Remove active session (logout)
export const removeActiveSession = async (userId) => {
    try {
        console.log('Removing active session for:', userId);
        const sessionRef = ref(db, `activeSessions/${userId}`);
        
        // Cancel the onDisconnect handler since we're manually logging out
        const disconnectRef = onDisconnect(sessionRef);
        await disconnectRef.cancel();
        
        // Remove the session
        await remove(sessionRef);
        console.log('Session removed successfully');
    } catch (err) {
        console.error('Error removing session:', err);
        throw err;
    }
};

// Listen for session changes (to detect if logged out from another tab)
export const subscribeToUserSession = (userId, callback) => {
    const sessionRef = ref(db, `activeSessions/${userId}`);
    return onValue(sessionRef, (snapshot) => {
        callback(snapshot.exists() ? snapshot.val() : null);
    });
};

// ==================== STUDENT FUNCTIONS ====================

export const createStudent = async (sapId, data) => {
    await set(ref(db, `students/${sapId}`), {
        ...data,
        createdAt: Date.now()
    });
};

export const getStudent = async (sapId) => {
    const snapshot = await get(child(ref(db), `students/${sapId}`));
    return snapshot.exists() ? snapshot.val() : null;
};

export const updateStudent = async (sapId, data) => {
    await update(ref(db, `students/${sapId}`), data);
};

export const getStudentsBySection = async (year, semester, division, section) => {
    const snapshot = await get(child(ref(db), 'students'));
    if (!snapshot.exists()) {
        console.log('No students node in database');
        return [];
    }
    
    const students = snapshot.val();
    console.log('=== STUDENT QUERY DEBUG ===');
    console.log('Total students in DB:', Object.keys(students).length);
    console.log('Sample student:', Object.values(students)[0]);
    console.log('Looking for:', { 
        year: `${year} (${typeof year})`, 
        semester: `${semester} (${typeof semester})`, 
        division: `${division} (${typeof division})`, 
        section: `${section} (${typeof section})` 
    });
    
    const filtered = Object.values(students).filter(student => {
        console.log(`Checking student ${student.sapId}:`, {
            studentYear: `${student.year} (${typeof student.year})`,
            studentSemester: `${student.semester} (${typeof student.semester})`,
            studentDivision: `${student.division} (${typeof student.division})`,
            studentSection: `${student.section} (${typeof student.section})`,
            yearMatch: student.year === year,
            semesterMatch: student.semester === semester,
            divisionMatch: student.division === division,
            sectionMatch: String(student.section) === String(section)
        });
        
        const match = student.year === year &&
            student.semester === semester &&
            student.division === division &&
            String(student.section) === String(section);
        
        if (match) {
            console.log('✓ MATCHED:', student.name);
        }
        return match;
    });
    
    console.log('Filtered result:', filtered.length, 'students');
    console.log('=== END DEBUG ===');
    return filtered;
};

export const isStudentInActiveSession = async (sapId) => {
    const sessionsSnapshot = await get(child(ref(db), 'sessions'));
    if (!sessionsSnapshot.exists()) return false;
    
    const sessions = sessionsSnapshot.val();
    for (const sessionId in sessions) {
        const session = sessions[sessionId];
        if (session.status === 'active' && session.seats) {
            for (const seatNum in session.seats) {
                const seat = session.seats[seatNum];
                if (seat.studentId === sapId) {
                    return { inSession: true, sessionId, sessionTitle: session.title };
                }
            }
        }
    }
    return { inSession: false };
};

// ==================== SESSION FUNCTIONS ====================

export const createSession = async (sessionData) => {
    const sessionRef = push(ref(db, 'sessions'));
    const sessionId = sessionRef.key;

    // Fetch assigned students for this section
    let assignedStudents = [];
    try {
        assignedStudents = await getStudentsBySection(
            sessionData.year,
            sessionData.semester,
            sessionData.division,
            sessionData.section
        );
    } catch (err) {
        console.error('Error fetching students for session:', err);
    }

    // Create assigned students object with default attendance status
    const assignedStudentsObj = {};
    assignedStudents.forEach(student => {
        assignedStudentsObj[student.sapId] = {
            sapId: student.sapId,
            name: student.name,
            attendanceStatus: 'Absent', // Default to absent
            joinTime: null,
            leaveTime: null,
            marks: 0,
            submissions: 0
        };
    });

    await set(sessionRef, {
        ...sessionData,
        sessionId,
        status: 'active',
        createdAt: Date.now(),
        seats: {},
        assignedStudents: assignedStudentsObj
    });

    // Set active session for the lab
    await set(ref(db, `activeLabSessions/${sessionData.labId}`), sessionId);

    return sessionId;
};

export const getSession = async (sessionId) => {
    const snapshot = await get(child(ref(db), `sessions/${sessionId}`));
    return snapshot.exists() ? snapshot.val() : null;
};

export const getActiveSessionForLab = async (labId) => {
    const snapshot = await get(child(ref(db), `activeLabSessions/${labId}`));
    if (snapshot.exists()) {
        return await getSession(snapshot.val());
    }
    return null;
};

export const getAllActiveSessions = async () => {
    const snapshot = await get(child(ref(db), 'sessions'));
    if (!snapshot.exists()) return [];

    const sessions = snapshot.val();
    return Object.values(sessions).filter(s => s.status === 'active');
};

export const endSession = async (sessionId, marksData = {}) => {
    const { preserveSubmissionsOnSessionEnd } = await import('./utils/submissionRetention.js');
    const { releaseSeatWithRetry } = await import('./utils/seatManagement.js');
    
    const session = await getSession(sessionId);
    if (session) {
        // Release all occupied seats
        const seats = session.seats || {};
        const occupiedSeats = Object.entries(seats).filter(([_, seat]) => seat.studentId);
        
        for (const [seatNumber, _] of occupiedSeats) {
            await releaseSeatWithRetry(sessionId, seatNumber);
        }
        
        // Preserve all submissions
        await preserveSubmissionsOnSessionEnd(sessionId);
        
        await update(ref(db, `sessions/${sessionId}`), {
            status: 'ended',
            endedAt: Date.now(),
            marks: marksData
        });
        await remove(ref(db, `activeLabSessions/${session.labId}`));
    }
};

export const updateSessionSettings = async (sessionId, updates) => {
    await update(ref(db, `sessions/${sessionId}`), updates);
};

// ==================== SEAT FUNCTIONS ====================

export const occupySeat = async (sessionId, seatNumber, studentData) => {
    // Import the new tracking function
    const { occupySeatWithTracking } = await import('./utils/seatManagement.js');
    
    try {
        const result = await occupySeatWithTracking(sessionId, seatNumber, studentData);
        
        // Also mark attendance in the old system for backward compatibility
        const session = await getSession(sessionId);
        if (session && session.createdAt) {
            await markAttendance(sessionId, studentData.sapId, studentData, session.createdAt);
        }
        
        return result;
    } catch (error) {
        throw new Error('Failed to occupy seat: ' + error.message);
    }
};

export const releaseSeat = async (sessionId, seatNumber) => {
    // Clear the seat but preserve submission data
    await update(ref(db, `sessions/${sessionId}/seats/${seatNumber}`), {
        status: 'empty',
        studentId: null,
        studentName: null
        // submissions and taskSubmissions are preserved
    });
};

export const leaveSeat = async (sessionId, seatNumber) => {
    // Import the new release function
    const { releaseSeatWithRetry } = await import('./utils/seatManagement.js');
    const { updateRetentionOnLogout } = await import('./utils/submissionRetention.js');
    
    try {
        const seatRef = ref(db, `sessions/${sessionId}/seats/${seatNumber}`);
        
        // Get student ID before clearing seat
        const seatSnapshot = await get(seatRef);
        const studentId = seatSnapshot.exists() ? seatSnapshot.val().studentId : null;
        
        // Update retention expiry for submissions
        if (studentId) {
            await updateRetentionOnLogout(sessionId, studentId);
        }
        
        // Update leave time in old attendance system
        if (studentId) {
            await updateLeaveTime(sessionId, studentId);
        }
        
        // Release seat with retry logic
        await releaseSeatWithRetry(sessionId, seatNumber);
    } catch (err) {
        console.error('Error leaving seat:', err);
        throw err;
    }
};

// Force release a seat (for faculty to clear dead seats)
export const forceReleaseSeat = async (sessionId, seatNumber) => {
    // Get student ID before clearing seat
    const seatSnapshot = await get(ref(db, `sessions/${sessionId}/seats/${seatNumber}`));
    const studentId = seatSnapshot.exists() ? seatSnapshot.val().studentId : null;
    
    // Update leave time in attendance
    if (studentId) {
        await updateLeaveTime(sessionId, studentId);
    }
    
    // Clear the seat but preserve submission data
    await update(ref(db, `sessions/${sessionId}/seats/${seatNumber}`), {
        status: 'empty',
        studentId: null,
        studentName: null,
        occupiedAt: null,
        isSharing: false
        // submissions and taskSubmissions are preserved
    });
};

// Validate and clean up stale seats (seats occupied for too long without activity)
export const validateAndCleanupSeats = async (sessionId) => {
    const seatsSnapshot = await get(ref(db, `sessions/${sessionId}/seats`));
    if (!seatsSnapshot.exists()) return { cleaned: 0, seats: [] };
    
    const seats = seatsSnapshot.val();
    const cleanedSeats = [];
    let cleanedCount = 0;
    
    // Check each occupied seat
    for (const [seatNum, seatData] of Object.entries(seats)) {
        if (seatData.status === 'occupied' && seatData.studentId) {
            // If seat has been occupied for more than 6 hours, it's likely stale
            const occupiedDuration = Date.now() - (seatData.occupiedAt || 0);
            const sixHours = 6 * 60 * 60 * 1000;
            
            if (occupiedDuration > sixHours) {
                await forceReleaseSeat(sessionId, seatNum);
                cleanedSeats.push({ seatNum, studentId: seatData.studentId, studentName: seatData.studentName });
                cleanedCount++;
            }
        }
    }
    
    return { cleaned: cleanedCount, seats: cleanedSeats };
};

export const switchSeat = async (sessionId, oldSeat, newSeat, studentData) => {
    const oldSeatRef = ref(db, `sessions/${sessionId}/seats/${oldSeat}`);
    const newSeatRef = ref(db, `sessions/${sessionId}/seats/${newSeat}`);
    
    try {
        // First, check if new seat is available using transaction
        const newSeatResult = await runTransaction(newSeatRef, (currentData) => {
            if (currentData && currentData.studentId && currentData.studentId !== studentData.sapId) {
                return; // Abort - seat occupied
            }
            return currentData || { status: 'empty' };
        });
        
        if (!newSeatResult.committed) {
            throw new Error('Target seat is already occupied');
        }
        
        // Get old seat data
        const oldSeatSnapshot = await get(oldSeatRef);
        const oldSeatData = oldSeatSnapshot.exists() ? oldSeatSnapshot.val() : {};
        
        // Move to new seat with all preserved data
        await set(newSeatRef, {
            status: 'occupied',
            studentId: studentData.sapId,
            studentName: studentData.name,
            occupiedAt: oldSeatData.occupiedAt || Date.now(),
            switchedAt: Date.now(),
            submissions: oldSeatData.submissions || {},
            taskSubmissions: oldSeatData.taskSubmissions || {},
            isSharing: oldSeatData.isSharing || false
        });
        
        // Clear old seat
        await set(oldSeatRef, {
            status: 'empty',
            studentId: null,
            studentName: null
        });
        
    } catch (error) {
        throw new Error('Failed to switch seat: ' + error.message);
    }
};

// ==================== SUBMISSION FUNCTIONS ====================

export const addSubmission = async (sessionId, seatNumber, submission) => {
    const { storeSubmissionWithRetention } = await import('./utils/submissionRetention.js');
    
    // Get student ID from seat
    const seatSnapshot = await get(ref(db, `sessions/${sessionId}/seats/${seatNumber}`));
    const studentId = seatSnapshot.exists() ? seatSnapshot.val().studentId : null;
    const studentName = seatSnapshot.exists() ? seatSnapshot.val().studentName : null;
    
    if (!studentId) {
        throw new Error('No student found in seat');
    }
    
    // Store in new retention system
    const submissionId = await storeSubmissionWithRetention(sessionId, studentId, seatNumber, {
        ...submission,
        studentName
    });
    
    // Also store in old seat-based system for backward compatibility
    const submissionRef = push(ref(db, `sessions/${sessionId}/seats/${seatNumber}/submissions`));
    await set(submissionRef, {
        ...submission,
        submissionId: submissionRef.key,
        uploadedAt: Date.now()
    });

    // Update seat status to submitted
    await update(ref(db, `sessions/${sessionId}/seats/${seatNumber}`), {
        status: 'submitted'
    });

    return submissionId;
};

export const deleteSubmission = async (sessionId, seatNumber, submissionId) => {
    await remove(ref(db, `sessions/${sessionId}/seats/${seatNumber}/submissions/${submissionId}`));
};

export const updateSubmission = async (sessionId, seatNumber, submissionId, data) => {
    await update(ref(db, `sessions/${sessionId}/seats/${seatNumber}/submissions/${submissionId}`), data);
};

// ==================== TASK SUBMISSION FUNCTIONS ====================

export const addTaskSubmission = async (sessionId, seatNumber, taskId, submission) => {
    const { storeSubmissionWithRetention } = await import('./utils/submissionRetention.js');
    
    // Get student ID from seat
    const seatSnapshot = await get(ref(db, `sessions/${sessionId}/seats/${seatNumber}`));
    const studentId = seatSnapshot.exists() ? seatSnapshot.val().studentId : null;
    const studentName = seatSnapshot.exists() ? seatSnapshot.val().studentName : null;
    
    if (!studentId) {
        throw new Error('No student found in seat');
    }
    
    // Store in new retention system
    await storeSubmissionWithRetention(sessionId, studentId, seatNumber, {
        ...submission,
        taskId,
        studentName
    });
    
    // Also store in old seat-based system for backward compatibility
    const submissionRef = ref(db, `sessions/${sessionId}/seats/${seatNumber}/taskSubmissions/${taskId}`);
    await set(submissionRef, {
        ...submission,
        submissionId: taskId,
        uploadedAt: Date.now()
    });
};

export const deleteTaskSubmission = async (sessionId, seatNumber, taskId) => {
    await remove(ref(db, `sessions/${sessionId}/seats/${seatNumber}/taskSubmissions/${taskId}`));
};

export const getTaskSubmissions = async (sessionId, taskId) => {
    const snapshot = await get(child(ref(db), `sessions/${sessionId}/seats`));
    if (!snapshot.exists()) return [];
    
    const seats = snapshot.val();
    const submissions = [];
    
    Object.entries(seats).forEach(([seatNum, seat]) => {
        if (seat.taskSubmissions && seat.taskSubmissions[taskId]) {
            submissions.push({
                seatNumber: seatNum,
                studentId: seat.studentId,
                studentName: seat.studentName,
                ...seat.taskSubmissions[taskId]
            });
        }
    });
    
    return submissions;
};

export const getStudentTaskSubmissions = async (sessionId, studentId) => {
    const snapshot = await get(child(ref(db), `sessions/${sessionId}/seats`));
    if (!snapshot.exists()) return [];
    
    const seats = snapshot.val();
    let submissions = [];
    
    Object.values(seats).forEach(seat => {
        if (seat.studentId === studentId && seat.taskSubmissions) {
            submissions = Object.values(seat.taskSubmissions);
        }
    });
    
    return submissions;
};

// ==================== FILE UPLOAD ====================

export const uploadFile = async (file, path) => {
    const fileRef = storageRef(storage, path);
    await uploadBytes(fileRef, file);
    return await getDownloadURL(fileRef);
};

// ==================== REALTIME LISTENERS ====================

export const subscribeToSession = (sessionId, callback) => {
    return onValue(ref(db, `sessions/${sessionId}`), (snapshot) => {
        callback(snapshot.exists() ? snapshot.val() : null);
    });
};

export const subscribeToSeats = (sessionId, callback) => {
    return onValue(ref(db, `sessions/${sessionId}/seats`), (snapshot) => {
        callback(snapshot.exists() ? snapshot.val() : {});
    });
};

// ==================== WEBRTC SIGNALING ====================

export const sendSignal = async (sessionId, toId, fromId, signal) => {
    const signalRef = push(ref(db, `sessions/${sessionId}/signals/${toId}/${fromId}`));
    await set(signalRef, {
        ...signal,
        timestamp: Date.now()
    });
};

export const subscribeToSignals = (sessionId, toId, callback) => {
    return onValue(ref(db, `sessions/${sessionId}/signals/${toId}`), (snapshot) => {
        if (snapshot.exists()) {
            callback(snapshot.val());
        } else {
            callback({});
        }
    });
};

export const clearSignals = async (sessionId, toId) => {
    await remove(ref(db, `sessions/${sessionId}/signals/${toId}`));
};

export const updateSeatSharing = async (sessionId, seatNumber, isSharing) => {
    await update(ref(db, `sessions/${sessionId}/seats/${seatNumber}`), {
        isSharing
    });
};

// ==================== STATS FUNCTIONS ====================

export const getFacultyStats = async (facultyId) => {
    const snapshot = await get(child(ref(db), 'sessions'));
    if (!snapshot.exists()) return { completed: 0, total: 0 };

    const sessions = Object.values(snapshot.val());
    const facultySessions = sessions.filter(s => s.facultyId === facultyId);

    return {
        completed: facultySessions.filter(s => s.status === 'ended').length,
        total: facultySessions.length
    };
};

// ==================== MARKS & REPORTS ====================

export const updateStudentMarks = async (sessionId, seatNumber, marks) => {
    await update(ref(db, `sessions/${sessionId}/seats/${seatNumber}`), {
        marks: marks
    });
};

export const getSessionReport = async (sessionId) => {
    const session = await getSession(sessionId);
    if (!session) return null;

    const assignedStudents = session.assignedStudents || {};
    const seats = session.seats || {};
    const reportData = [];

    // Include all assigned students (not just those who joined)
    Object.entries(assignedStudents).forEach(([sapId, studentData]) => {
        // Find if student occupied a seat
        let seatNumber = null;
        let submissions = 0;
        let status = studentData.attendanceStatus || 'Absent';
        
        // Check if student occupied a seat
        for (const [seatNum, seatData] of Object.entries(seats)) {
            if (seatData.studentId === sapId) {
                seatNumber = seatNum;
                submissions = Object.keys(seatData.submissions || {}).length;
                status = seatData.status || status;
                break;
            }
        }

        reportData.push({
            seatNumber: seatNumber || 'N/A',
            sapId: sapId,
            studentName: studentData.name,
            submissions: submissions,
            marks: studentData.marks || 0,
            status: status,
            attendanceStatus: studentData.attendanceStatus || 'Absent'
        });
    });

    // Sort by SAP ID
    reportData.sort((a, b) => a.sapId.localeCompare(b.sapId));

    return {
        sessionId: session.sessionId,
        title: session.title,
        subject: session.subject,
        facultyName: session.facultyName,
        year: session.year,
        division: session.division,
        semester: session.semester,
        section: session.section,
        labId: session.labId,
        createdAt: session.createdAt,
        endedAt: session.endedAt,
        students: reportData
    };
};

export const generateCSV = (reportData) => {
    if (!reportData || reportData.students.length === 0) return '';

    const headers = ['SAP ID', 'Student Name', 'Attendance', 'Seat Number', 'Submissions', 'Marks'];
    const rows = reportData.students.map(student => [
        student.sapId,
        student.studentName,
        student.attendanceStatus || 'Absent',
        student.seatNumber || 'N/A',
        student.submissions,
        student.marks
    ]);

    const csvContent = [
        ['Lab Report'],
        ['Session ID', reportData.sessionId],
        ['Title', reportData.title],
        ['Subject', reportData.subject],
        ['Faculty', reportData.facultyName],
        ['Year', reportData.year],
        ['Division', reportData.division],
        ['Lab', reportData.labId],
        [],
        headers,
        ...rows
    ]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n');

    return csvContent;
};

export const getSemesterReport = async (facultyId, year, semester) => {
    const snapshot = await get(child(ref(db), 'sessions'));
    if (!snapshot.exists()) return { students: {} };

    const allSessions = Object.values(snapshot.val());
    const sessionList = allSessions.filter(s => 
        s.facultyId === facultyId && 
        s.year === year && 
        s.semester === semester && 
        s.status === 'ended'
    );

    const studentMarks = {};

    // Collect all marks from sessions
    for (const session of sessionList) {
        const seats = session.seats || {};
        Object.entries(seats).forEach(([_, seatData]) => {
            if (seatData.studentId) {
                if (!studentMarks[seatData.studentId]) {
                    studentMarks[seatData.studentId] = {
                        sapId: seatData.studentId,
                        studentName: seatData.studentName,
                        labs: []
                    };
                }
                studentMarks[seatData.studentId].labs.push({
                    subject: session.subject,
                    marks: seatData.marks || 0
                });
            }
        });
    }

    return {
        year,
        semester,
        sessions: sessionList.length,
        students: Object.values(studentMarks)
    };
};

// ==================== ATTENDANCE FUNCTIONS ====================

export const markAttendance = async (sessionId, studentId, studentData, sessionStartTime) => {
    const joinTime = Date.now();
    const gracePeriod = 900000; // 15 minutes in milliseconds
    const status = (joinTime - sessionStartTime) > gracePeriod ? 'Late' : 'Present';
    
    const attendanceRecord = {
        studentId,
        sessionId,
        sapId: studentData.sapId,
        name: studentData.name,
        joinTime,
        leaveTime: null, // Reset leave time when rejoining
        status
    };
    
    await set(ref(db, `attendance/${sessionId}/${studentId}`), attendanceRecord);
    
    // Also update the assignedStudents object in the session
    await update(ref(db, `sessions/${sessionId}/assignedStudents/${studentId}`), {
        attendanceStatus: status,
        joinTime,
        leaveTime: null // Reset leave time when rejoining
    });
    
    return attendanceRecord;
};

export const updateLeaveTime = async (sessionId, studentId) => {
    const leaveTime = Date.now();
    await update(ref(db, `attendance/${sessionId}/${studentId}`), { leaveTime });
    
    // Also update in assignedStudents
    await update(ref(db, `sessions/${sessionId}/assignedStudents/${studentId}`), {
        leaveTime
    });
};

export const markStudentAbsent = async (sessionId, studentId) => {
    // Update in assignedStudents
    await update(ref(db, `sessions/${sessionId}/assignedStudents/${studentId}`), {
        attendanceStatus: 'Absent',
        joinTime: null,
        leaveTime: null
    });
    
    // Remove from attendance if exists
    await remove(ref(db, `attendance/${sessionId}/${studentId}`));
};

export const getAttendanceForSession = async (sessionId) => {
    const snapshot = await get(child(ref(db), `attendance/${sessionId}`));
    if (!snapshot.exists()) return [];
    return Object.values(snapshot.val());
};

export const getAttendancePercentage = async (studentId) => {
    const snapshot = await get(child(ref(db), 'attendance'));
    if (!snapshot.exists()) return 0;
    
    const allAttendance = snapshot.val();
    let totalSessions = 0;
    let attendedSessions = 0;
    
    Object.values(allAttendance).forEach(sessionAttendance => {
        if (sessionAttendance[studentId]) {
            totalSessions++;
            if (sessionAttendance[studentId].status === 'Present' || sessionAttendance[studentId].status === 'Late') {
                attendedSessions++;
            }
        }
    });
    
    return totalSessions > 0 ? Math.round((attendedSessions / totalSessions) * 100) : 0;
};

export const exportAttendanceCSV = (attendanceRecords) => {
    if (!attendanceRecords || attendanceRecords.length === 0) return '';
    
    const headers = ['SAP ID', 'Name', 'Join Time', 'Leave Time', 'Status'];
    const rows = attendanceRecords.map(record => [
        record.sapId,
        record.name,
        new Date(record.joinTime).toLocaleString(),
        record.leaveTime ? new Date(record.leaveTime).toLocaleString() : 'Still in session',
        record.status
    ]);
    
    const csvContent = [headers, ...rows]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n');
    
    return csvContent;
};

// ==================== GRADING FUNCTIONS ====================

export const saveGrade = async (sessionId, seatNumber, marks, facultyId, maxMarks = 10) => {
    const grade = {
        marks,
        maxMarks,
        gradedBy: facultyId,
        gradedAt: Date.now()
    };
    
    await update(ref(db, `sessions/${sessionId}/seats/${seatNumber}`), { grade });
};

export const getStudentGrades = async (studentId) => {
    const sessionsSnapshot = await get(child(ref(db), 'sessions'));
    if (!sessionsSnapshot.exists()) return [];
    
    const sessions = sessionsSnapshot.val();
    const grades = [];
    
    Object.values(sessions).forEach(session => {
        if (session.seats) {
            Object.values(session.seats).forEach(seat => {
                if (seat.studentId === studentId && seat.grade) {
                    grades.push({
                        sessionTitle: session.title,
                        subject: session.subject,
                        marks: seat.grade.marks,
                        maxMarks: seat.grade.maxMarks,
                        gradedAt: seat.grade.gradedAt
                    });
                }
            });
        }
    });
    
    return grades;
};

export const calculateStudentAverage = (grades) => {
    if (!grades || grades.length === 0) return 0;
    const total = grades.reduce((sum, grade) => sum + (grade.marks / grade.maxMarks) * 100, 0);
    return Math.round(total / grades.length);
};

export const exportGradeSheet = (sessionData) => {
    if (!sessionData || !sessionData.students || sessionData.students.length === 0) return '';
    
    const headers = ['SAP ID', 'Name', 'Marks', 'Max Marks', 'Percentage'];
    const rows = sessionData.students.map(student => [
        student.sapId,
        student.studentName,
        student.grade?.marks || 0,
        student.grade?.maxMarks || 10,
        student.grade ? Math.round((student.grade.marks / student.grade.maxMarks) * 100) : 0
    ]);
    
    const csvContent = [
        ['Grade Sheet'],
        ['Session', sessionData.title],
        ['Subject', sessionData.subject],
        [],
        headers,
        ...rows
    ]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n');
    
    return csvContent;
};

// ==================== SCHEDULED SESSIONS ====================

export const createScheduledSession = async (sessionData) => {
    const sessionRef = push(ref(db, 'scheduledSessions'));
    const sessionId = sessionRef.key;
    
    await set(sessionRef, {
        ...sessionData,
        id: sessionId,
        createdAt: Date.now(),
        status: 'scheduled'
    });
    
    return sessionId;
};

export const getScheduledSessions = async (filters = {}) => {
    const snapshot = await get(child(ref(db), 'scheduledSessions'));
    if (!snapshot.exists()) return [];
    
    let sessions = Object.values(snapshot.val());
    
    // Apply filters
    if (filters.facultyId) {
        sessions = sessions.filter(s => s.facultyId === filters.facultyId);
    }
    if (filters.division && filters.section) {
        sessions = sessions.filter(s => s.division === filters.division && s.section === filters.section);
    }
    if (filters.month) {
        const monthStart = new Date(filters.month);
        monthStart.setDate(1);
        const monthEnd = new Date(monthStart);
        monthEnd.setMonth(monthEnd.getMonth() + 1);
        
        sessions = sessions.filter(s => {
            const sessionDate = new Date(s.date);
            return sessionDate >= monthStart && sessionDate < monthEnd;
        });
    }
    
    return sessions;
};

export const updateScheduledSession = async (sessionId, updates) => {
    await update(ref(db, `scheduledSessions/${sessionId}`), updates);
};

export const deleteScheduledSession = async (sessionId) => {
    await remove(ref(db, `scheduledSessions/${sessionId}`));
};

// ==================== AUTO-END SESSION ====================

export const checkAndAutoEndSession = async (sessionId) => {
    const session = await getSession(sessionId);
    if (!session || session.status !== 'active') return false;
    
    // Check if session has end time
    if (!session.endTime) return false;
    
    // Parse end time (format: "HH:mm")
    const [endHour, endMinute] = session.endTime.split(':').map(Number);
    const now = new Date();
    const endDateTime = new Date(session.createdAt);
    endDateTime.setHours(endHour, endMinute, 0, 0);
    
    // If current time is past end time, auto-end the session
    if (now >= endDateTime) {
        await endSession(sessionId);
        return true;
    }
    
    return false;
};

export default app;


// ==================== NEW ATTENDANCE HISTORY FUNCTIONS ====================
export { 
    recordEntry, 
    recordExit, 
    getStudentAttendanceHistory, 
    getSessionAttendanceSummary,
    validateAttendanceEntry,
    hasOverlappingPeriods
} from './utils/attendanceTracking.js';

// ==================== NEW SEAT MANAGEMENT FUNCTIONS ====================
export { 
    occupySeatWithTracking, 
    releaseSeatWithRetry, 
    handleDisconnection,
    getStudentActiveSession
} from './utils/seatManagement.js';

// ==================== NEW SUBMISSION RETENTION FUNCTIONS ====================
export { 
    storeSubmissionWithRetention, 
    updateRetentionOnLogout, 
    restoreSubmissionsOnRejoin,
    cleanupExpiredSubmissions,
    getStudentSubmissions,
    getAllSessionSubmissions,
    preserveSubmissionsOnSessionEnd
} from './utils/submissionRetention.js';

// ==================== NEW SESSION LIFECYCLE FUNCTIONS ====================
export { 
    checkAndAutoEndSessions, 
    autoEndSession, 
    startSessionTimeoutMonitor,
    calculateHoursOverdue,
    runHealthCheck,
    cleanupStaleSession,
    markSessionWarning,
    updateHealthStatus,
    logHealthAction,
    startHealthMonitor,
    getSessionHealth
} from './utils/sessionLifecycle.js';
