# Debugging Guide - Student Display Issue

## 🔍 How to Debug Student Display

### Step 1: Open Browser Console
1. Go to https://nmims-labpulse.web.app
2. Press **F12** (or Right-click → Inspect)
3. Click on the **Console** tab

### Step 2: Login and Navigate
1. Login as faculty (ID: 6304857, Password: 123456)
2. Go to "Start New Lab"
3. Select:
   - Year: Year 1
   - Division: Division A
   - Section: Section 2
   - Semester: Semester 2

### Step 3: Check Console Logs
You should see detailed logs like this:

```
=== STUDENT QUERY DEBUG ===
Total students in DB: 5
Sample student: {sapId: "70572500001", name: "Aarav Patel", year: 1, ...}
Looking for: {
  year: "1 (number)",
  semester: "2 (number)",
  division: "A (string)",
  section: "2 (string)"
}
Checking student 70572500001: {
  studentYear: "1 (number)",
  studentSemester: "2 (number)",
  studentDivision: "A (string)",
  studentSection: "2 (string)",
  yearMatch: true,
  semesterMatch: true,
  divisionMatch: true,
  sectionMatch: true
}
✓ MATCHED: Aarav Patel
Filtered result: 1 students
=== END DEBUG ===
```

### Step 4: Analyze the Output

#### ✅ If you see "✓ MATCHED" messages:
- Students are in the database
- Query is working
- UI should update (if not, it's a React state issue)

#### ❌ If you see "0 students" or no matches:
Check the mismatch reasons:

**Common Issues:**

1. **Type Mismatch**:
   ```
   Looking for: year: "1 (number)"
   Student has: year: "1 (string)"
   ```
   **Solution**: Student data has wrong type. Re-import with correct CSV format.

2. **Value Mismatch**:
   ```
   Looking for: section: "2"
   Student has: section: "1"
   ```
   **Solution**: You're filtering for wrong section. Check your CSV data.

3. **No Students in DB**:
   ```
   Total students in DB: 0
   ```
   **Solution**: Import students first using bulk import.

## 🔧 Fixing Common Issues

### Issue 1: Students Not Imported
**Symptoms**: "Total students in DB: 0"

**Solution**:
1. Go to Faculty Dashboard → Import Students
2. Upload CSV file
3. Wait for success message
4. Refresh the page
5. Try again

### Issue 2: Wrong Data Types
**Symptoms**: yearMatch: false, semesterMatch: false

**Solution**:
Your CSV has strings instead of numbers. Use this format:

```csv
sapId,name,year,semester,course,division,section,password
70572500001,Aarav Patel,1,2,CE,A,2,123456
```

**Important**: year and semester should be numbers (no quotes in CSV)

### Issue 3: Section Mismatch
**Symptoms**: sectionMatch: false

**Solution**:
Check your CSV - section should be "1" or "2" (string is fine)

If students have section "1" but you're selecting "Section 2", they won't match.

## 🏥 Lab Occupancy Not Showing

### Check Active Sessions
In console, you should see:
```
Active sessions: [{labId: "lab4", ...}]
Occupied lab IDs: ["lab4"]
```

### If Lab Shows as Available but Should be Occupied:

1. **Check if session is active**:
   - Go to Firebase Console
   - Check `sessions/` node
   - Find your session
   - Verify `status: "active"`

2. **Check labId format**:
   - Should be: "lab1", "lab2", "lab3", "lab4", "lab5", "lab6", or "hpc"
   - Not: "Lab 1", "LAB1", etc.

3. **Refresh the page**:
   - Lab status updates every 10 seconds
   - Or refresh manually

## 📊 Firebase Database Structure

### Correct Student Structure:
```json
{
  "students": {
    "70572500001": {
      "sapId": "70572500001",
      "name": "Aarav Patel",
      "year": 1,           // NUMBER
      "semester": 2,       // NUMBER
      "course": "CE",
      "division": "A",     // STRING
      "section": "2",      // STRING
      "password": "123456",
      "createdAt": 1707321600000
    }
  }
}
```

### Correct Session Structure:
```json
{
  "sessions": {
    "session123": {
      "sessionId": "session123",
      "labId": "lab4",     // MUST match lab dropdown
      "status": "active",  // MUST be "active"
      "year": 1,
      "semester": 2,
      "division": "A",
      "section": "2",
      ...
    }
  }
}
```

## 🎯 Quick Checklist

Before reporting an issue, verify:

- [ ] Students are imported (check Firebase Console)
- [ ] Year and semester are numbers in database
- [ ] Division and section match exactly
- [ ] Browser console shows detailed logs
- [ ] Page is refreshed after import
- [ ] Using correct faculty account
- [ ] Firebase rules allow read access

## 💬 Still Not Working?

If after following this guide students still don't show:

1. **Take a screenshot** of:
   - Browser console logs
   - Firebase database (students node)
   - The form with your selections

2. **Share**:
   - What you selected (Year, Semester, Division, Section)
   - What the console logs show
   - What's in your Firebase database

3. **Check**:
   - Are you on the latest deployment? (Clear cache: Ctrl+Shift+R)
   - Is Firebase database accessible?
   - Any errors in console (red text)?

---

## 🚀 Latest Deployment

**URL**: https://nmims-labpulse.web.app
**Version**: Latest (with enhanced debugging)
**Features**:
- Detailed console logging
- Type checking for all fields
- Real-time lab occupancy updates
- Auto-refresh every 10 seconds
