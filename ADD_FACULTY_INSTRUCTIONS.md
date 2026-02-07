# How to Add Faculty Members

## Method 1: Using Firebase Console (Recommended)

1. **Open Firebase Console**:
   - Go to https://console.firebase.google.com/project/nmims-labpulse/database
   - Navigate to Realtime Database

2. **Add Faculty**:
   - Click on the `faculty` node (or create it if it doesn't exist)
   - Click the `+` button to add a new child
   - Enter the faculty ID as the key (e.g., `6304857`)
   - Add the following fields:

```json
{
  "id": "6304857",
  "name": "Dr. Priya Sharma",
  "password": "123456",
  "email": "priya.sharma@nmims.edu",
  "department": "Computer Engineering",
  "createdAt": 1707321600000
}
```

3. **Repeat for more faculty**:
   - Click `+` again to add another faculty member
   - Use different ID (e.g., `6304858`)

```json
{
  "id": "6304858",
  "name": "Prof. Rahul Kumar",
  "password": "123456",
  "email": "rahul.kumar@nmims.edu",
  "department": "Computer Science & DS",
  "createdAt": 1707321600000
}
```

## Method 2: Using Browser Console (Quick)

1. **Open the webapp**: https://nmims-labpulse.web.app
2. **Open browser console** (F12)
3. **Paste and run this code**:

```javascript
// Import Firebase functions
import { db, ref, set } from './firebase';

// Add Faculty 1
await set(ref(db, 'faculty/6304857'), {
  id: '6304857',
  name: 'Dr. Priya Sharma',
  password: '123456',
  email: 'priya.sharma@nmims.edu',
  department: 'Computer Engineering',
  createdAt: Date.now()
});

// Add Faculty 2
await set(ref(db, 'faculty/6304858'), {
  id: '6304858',
  name: 'Prof. Rahul Kumar',
  password: '123456',
  email: 'rahul.kumar@nmims.edu',
  department: 'Computer Science & DS',
  createdAt: Date.now()
});

console.log('Faculty members added successfully!');
```

## Method 3: Create a Temporary Admin Page

I can create a simple admin page in the app where you can add faculty members through a form. Would you like me to do that?

## Demo Faculty Credentials

After adding, you can login with:

**Faculty 1**:
- ID: `6304857`
- Password: `123456`
- Name: Dr. Priya Sharma

**Faculty 2**:
- ID: `6304858`
- Password: `123456`
- Name: Prof. Rahul Kumar

**Existing Faculty**:
- ID: `6304856`
- Password: `123456`
- Name: Faculty Admin

## Security Note

Remember to change the default passwords after first login using the "Edit Profile" feature!
