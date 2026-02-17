# Faculty Login Credentials

## All Faculty Members

All faculty members have been added to Firebase with the following credentials:

### 1. Faculty Admin
- **ID**: `6304856`
- **Password**: `123456`
- **Name**: Faculty Admin
- **Email**: admin@nmims.edu
- **Department**: STME (School of Technology Management and Engineering)

### 2. Dr. Priya Sharma
- **ID**: `6304857`
- **Password**: `123456`
- **Name**: Dr. Priya Sharma
- **Email**: priya.sharma@nmims.edu
- **Department**: STME (School of Technology Management and Engineering)

### 3. Prof. Rahul Kumar
- **ID**: `6304858`
- **Password**: `123456`
- **Name**: Prof. Rahul Kumar
- **Email**: rahul.kumar@nmims.edu
- **Department**: STME (School of Technology Management and Engineering)

### 4. Faculty 40004803 ⭐ NEW
- **ID**: `40004803`
- **Password**: `123456`
- **Name**: Faculty 40004803
- **Email**: 40004803@nmims.edu
- **Department**: STME (School of Technology Management and Engineering)

---

## How Faculty Data is Added to Firebase

The faculty members are automatically created/updated when the application loads. This is handled in `src/App.jsx`:

```javascript
useEffect(() => {
  const initFaculty = async () => {
    try {
      const facultyMembers = [
        {
          id: '40004803',
          password: '123456',
          name: 'Faculty 40004803',
          email: '40004803@nmims.edu',
          department: 'STME (School of Technology Management and Engineering)'
        },
        // ... other faculty members
      ];

      for (const faculty of facultyMembers) {
        // Always update/create faculty to ensure latest data
        await set(ref(db, `faculty/${faculty.id}`), {
          ...faculty,
          createdAt: Date.now()
        });
      }
    } catch (err) {
      console.log('Firebase init:', err.message);
    }
  };
  initFaculty();
}, []);
```

### Firebase Database Structure

Faculty data is stored in Firebase Realtime Database at:
```
/faculty
  /6304856
    - id: "6304856"
    - password: "123456"
    - name: "Faculty Admin"
    - email: "admin@nmims.edu"
    - department: "STME (School of Technology Management and Engineering)"
    - createdAt: 1707350400000
  /40004803
    - id: "40004803"
    - password: "123456"
    - name: "Faculty 40004803"
    - email: "40004803@nmims.edu"
    - department: "STME (School of Technology Management and Engineering)"
    - createdAt: 1707350400000
```

---

## How to Verify Faculty Was Added

### Method 1: Try Logging In
1. Go to: https://nmims-labpulse.web.app
2. Click "Faculty Login"
3. Enter ID: `40004803`
4. Enter Password: `123456`
5. Click "Sign In"

### Method 2: Check Firebase Console
1. Go to: https://console.firebase.google.com/project/nmims-labpulse/database
2. Navigate to **Realtime Database**
3. Look for path: `faculty/40004803`
4. You should see all the faculty data

### Method 3: Check Browser Console
1. Open the app: https://nmims-labpulse.web.app
2. Open browser DevTools (F12)
3. Go to Console tab
4. Look for messages: "Created/Updated faculty: Faculty 40004803"

---

## Important Notes

1. **Automatic Creation**: Faculty members are created/updated automatically when anyone loads the application
2. **Force Update**: The code now ALWAYS updates faculty data (removed the existence check) to ensure the latest information is in Firebase
3. **Department Updated**: All faculty departments changed to "STME (School of Technology Management and Engineering)"
4. **Default Password**: All faculty use password `123456` - should be changed after first login via Profile settings

---

## Time Display Features ✅

The following time-related features are now active:

### 1. Time Validation
- When creating a lab session, end time must be after start time
- Real-time error message displays if validation fails
- Form submission blocked if times are invalid

### 2. Time Display Locations
- **LabSessionView**: Shows ⏰ start - end time in header
- **StudentDashboard**: Shows session times for active labs
- **FacultyDashboard**: Shows session times for active labs
- **PreviousLabs**: Shows session times for completed labs
- **AttendanceView CSV**: Includes session time in exported reports

All changes are live at: **https://nmims-labpulse.web.app**
