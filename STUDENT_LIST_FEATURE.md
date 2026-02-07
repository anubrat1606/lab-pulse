# Pre-Populated Student List Feature

## Overview
Sessions now automatically include all students from the selected section, allowing faculty to track attendance and performance for all assigned students, not just those who joined the lab.

## Key Features

### 1. Pre-Populated Student List
- When creating a session, all students from the selected year/semester/division/section are automatically assigned
- Students are stored in `assignedStudents` object in the session
- Each student starts with default status: `Absent`

### 2. Comprehensive Attendance View
- Shows **all assigned students** (not just those who joined)
- Real-time updates when students join/leave
- Three attendance statuses:
  - **Present**: Joined within 15 minutes of session start
  - **Late**: Joined after 15 minutes
  - **Absent**: Did not join (default)

### 3. Manual Attendance Management
- Faculty can mark students as absent using "Mark Absent" button
- Removes attendance record and sets status to Absent
- Useful for correcting errors or handling special cases

### 4. Enhanced Session Reports
- Include **all assigned students** regardless of attendance
- Shows attendance status for each student
- Displays seat number (or N/A if didn't join)
- Shows submissions and marks for all students

### 5. Improved CSV Exports
- Contains all assigned students
- Format: SAP ID, Name, Attendance, Seat, Submissions, Marks
- Sorted by SAP ID for easy reference
- No longer limited to only students who joined

## How It Works

### Session Creation Flow
1. Faculty selects year, semester, division, section
2. System fetches all students matching those criteria
3. Session is created with `assignedStudents` object
4. Each student gets default values:
   ```javascript
   {
     sapId: "student_id",
     name: "Student Name",
     attendanceStatus: "Absent",
     joinTime: null,
     leaveTime: null,
     marks: 0,
     submissions: 0
   }
   ```

### When Student Joins
1. Student occupies a seat
2. `markAttendance()` is called
3. Updates `assignedStudents` with:
   - `attendanceStatus`: "Present" or "Late"
   - `joinTime`: timestamp
4. Creates attendance record in `attendance/{sessionId}/{studentId}`

### When Student Leaves
1. Student logs out or closes browser
2. `leaveSeat()` is called
3. Updates `assignedStudents` with:
   - `leaveTime`: timestamp
4. Updates attendance record

### Faculty Marks Absent
1. Faculty clicks "Mark Absent" button
2. `markStudentAbsent()` is called
3. Updates `assignedStudents`:
   - `attendanceStatus`: "Absent"
   - `joinTime`: null
   - `leaveTime`: null
4. Removes attendance record

## Database Structure

### Session Object
```javascript
{
  sessionId: "session_123",
  title: "Lab Session",
  // ... other session data
  assignedStudents: {
    "student_id_1": {
      sapId: "student_id_1",
      name: "Student Name",
      attendanceStatus: "Present" | "Late" | "Absent",
      joinTime: timestamp | null,
      leaveTime: timestamp | null,
      marks: 0,
      submissions: 0
    },
    // ... more students
  },
  seats: {
    // ... seat data
  }
}
```

## UI Changes

### Attendance View
- **Before**: Only showed students who joined
- **After**: Shows all assigned students with attendance status
- **New**: "Mark Absent" button for each student
- **New**: 4-column stats: Total Assigned, On Time, Late, Absent

### Session Report
- **Before**: Only showed students who occupied seats
- **After**: Shows all assigned students
- **New**: Attendance column showing Present/Late/Absent
- **New**: Seat column shows "N/A" for students who didn't join

### CSV Export
- **Before**: Only included students who joined
- **After**: Includes all assigned students
- **New Format**: SAP ID, Name, Attendance, Seat, Submissions, Marks
- **Sorted**: By SAP ID for easy reference

## Benefits

### For Faculty
1. **Complete Class Roster**: See all students at a glance
2. **Easy Absence Tracking**: Immediately see who didn't attend
3. **Accurate Reports**: All students included in reports and exports
4. **Manual Control**: Can mark students absent if needed
5. **Better Analytics**: Track attendance patterns across all students

### For Administration
1. **Comprehensive Records**: Every student accounted for
2. **Attendance Reports**: Include all students, not just attendees
3. **Performance Tracking**: See marks and submissions for entire class
4. **Audit Trail**: Complete record of who attended and who didn't

## Files Modified

1. **firebase.js**
   - `createSession()`: Pre-populate assignedStudents
   - `markAttendance()`: Update assignedStudents on join
   - `updateLeaveTime()`: Update assignedStudents on leave
   - `markStudentAbsent()`: New function to mark students absent
   - `getSessionReport()`: Include all assigned students
   - `generateCSV()`: Export all assigned students

2. **AttendanceView.jsx**
   - Show all assigned students
   - Add "Mark Absent" button
   - Update stats to show 4 categories
   - Real-time updates from session data

3. **SessionReport.jsx**
   - Display all assigned students
   - Show attendance status column
   - Update table headers and data

4. **StartLabForm.jsx**
   - Already had student preview (no changes needed)

## Testing Scenarios

✅ Create session with students in section
✅ All students appear in attendance view
✅ Students marked absent by default
✅ Student joins → status changes to Present/Late
✅ Faculty marks student absent → status changes
✅ Session report includes all students
✅ CSV export includes all students
✅ Real-time updates work correctly

## Future Enhancements

1. **Bulk Attendance Actions**
   - Mark all as present
   - Mark all as absent
   - Mark selected students

2. **Attendance Patterns**
   - Show attendance history for each student
   - Highlight students with low attendance
   - Generate attendance trend reports

3. **Notifications**
   - Alert faculty when student joins late
   - Notify students who are marked absent
   - Send attendance summary emails

4. **Integration with Marks**
   - Auto-calculate attendance marks
   - Deduct marks for absences
   - Bonus marks for perfect attendance

## Deployment

- **Status**: ✅ Deployed to production
- **URL**: https://nmims-labpulse.web.app
- **Date**: February 7, 2026
- **Version**: 1.5.0
