// ==================== ATTENDANCE HISTORY TRACKING ====================
// This module implements multiple entry/exit tracking for students during sessions

import { ref, push, get, update, increment, serverTimestamp } from 'firebase/database';
import { db } from '../firebase';

// Generate unique entry ID
const generateEntryId = () => {
  return `entry_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Record a new entry when student occupies a seat
 * @param {string} sessionId - Session ID
 * @param {string} studentId - Student SAP ID
 * @param {object} studentData - Student data (name, etc.)
 * @param {string} seatNumber - Seat number
 * @returns {Promise<string>} Entry ID
 */
export const recordEntry = async (sessionId, studentId, studentData, seatNumber) => {
  const entryId = generateEntryId();
  const entry = {
    entryId,
    entryTime: Date.now(),
    exitTime: null,
    seatNumber,
    status: 'active',
    studentName: studentData.name || studentData.studentName
  };
  
  // Add entry to the entries array
  const entriesRef = ref(db, `sessions/${sessionId}/attendanceHistory/${studentId}/entries`);
  await push(entriesRef, entry);
  
  // Update summary data
  const summaryRef = ref(db, `sessions/${sessionId}/attendanceHistory/${studentId}`);
  const summarySnapshot = await get(summaryRef);
  
  const updates = {
    totalEntries: increment(1),
    lastEntry: Date.now()
  };
  
  // Set firstEntry only if it doesn't exist
  if (!summarySnapshot.exists() || !summarySnapshot.val().firstEntry) {
    updates.firstEntry = Date.now();
  }
  
  await update(summaryRef, updates);
  
  return entryId;
};

/**
 * Record exit when student releases seat
 * @param {string} sessionId - Session ID
 * @param {string} studentId - Student SAP ID
 * @param {string} entryId - Entry ID to update
 * @returns {Promise<void>}
 */
export const recordExit = async (sessionId, studentId, entryId) => {
  const exitTime = Date.now();
  const entriesRef = ref(db, `sessions/${sessionId}/attendanceHistory/${studentId}/entries`);
  
  // Find the active entry
  const snapshot = await get(entriesRef);
  if (snapshot.exists()) {
    const entries = snapshot.val();
    const activeEntry = Object.entries(entries).find(([_, e]) => e.entryId === entryId);
    
    if (activeEntry) {
      const [key, entry] = activeEntry;
      const duration = exitTime - entry.entryTime;
      
      // Update the entry with exit time
      await update(ref(db, `sessions/${sessionId}/attendanceHistory/${studentId}/entries/${key}`), {
        exitTime,
        status: 'completed',
        duration
      });
      
      // Update summary data
      await update(ref(db, `sessions/${sessionId}/attendanceHistory/${studentId}`), {
        totalDuration: increment(duration),
        lastExit: exitTime
      });
    }
  }
};

/**
 * Get all entries for a student
 * @param {string} sessionId - Session ID
 * @param {string} studentId - Student SAP ID
 * @returns {Promise<object|null>} Attendance history
 */
export const getStudentAttendanceHistory = async (sessionId, studentId) => {
  const snapshot = await get(ref(db, `sessions/${sessionId}/attendanceHistory/${studentId}`));
  return snapshot.exists() ? snapshot.val() : null;
};

/**
 * Get attendance summary for all students
 * @param {string} sessionId - Session ID
 * @returns {Promise<Array>} Array of attendance summaries
 */
export const getSessionAttendanceSummary = async (sessionId) => {
  const snapshot = await get(ref(db, `sessions/${sessionId}/attendanceHistory`));
  if (!snapshot.exists()) return [];
  
  const history = snapshot.val();
  return Object.entries(history).map(([studentId, data]) => ({
    studentId,
    totalEntries: data.totalEntries || 0,
    totalDuration: data.totalDuration || 0,
    firstEntry: data.firstEntry,
    lastExit: data.lastExit,
    entries: data.entries ? Object.values(data.entries).sort((a, b) => a.entryTime - b.entryTime) : []
  }));
};

/**
 * Validate attendance entry (entry time before exit time)
 * @param {object} entry - Attendance entry
 * @returns {boolean} Is valid
 */
export const validateAttendanceEntry = (entry) => {
  if (!entry.exitTime) return true; // Active entries are valid
  return entry.entryTime < entry.exitTime;
};

/**
 * Check for overlapping attendance periods
 * @param {Array} entries - Array of attendance entries
 * @returns {boolean} Has overlaps
 */
export const hasOverlappingPeriods = (entries) => {
  const completed = entries.filter(e => e.exitTime).sort((a, b) => a.entryTime - b.entryTime);
  
  for (let i = 0; i < completed.length - 1; i++) {
    const current = completed[i];
    const next = completed[i + 1];
    
    // Check if current exit time is after next entry time (overlap)
    if (current.exitTime > next.entryTime) {
      return true;
    }
  }
  
  return false;
};
