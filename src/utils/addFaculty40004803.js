import { db, ref, set } from '../firebase';

/**
 * Script to add faculty member with ID 40004803 to Firebase
 * 
 * To run this script:
 * 1. Import this function in a component (e.g., HomePage or FacultyDashboard)
 * 2. Call it once on component mount or via a button click
 * 3. Check Firebase console to verify the data was added
 */

export const addFaculty40004803 = async () => {
  try {
    const facultyData = {
      id: '40004803',
      password: '123456', // Default password - should be changed after first login
      name: 'Faculty 40004803',
      email: '40004803@nmims.edu',
      department: 'Computer Engineering',
      createdAt: Date.now()
    };

    // Write to Firebase Realtime Database
    await set(ref(db, `faculty/${facultyData.id}`), facultyData);
    
    console.log('✅ Faculty member added successfully!');
    console.log('Faculty ID:', facultyData.id);
    console.log('Password:', facultyData.password);
    console.log('Name:', facultyData.name);
    
    return {
      success: true,
      message: 'Faculty member added successfully',
      credentials: {
        id: facultyData.id,
        password: facultyData.password
      }
    };
  } catch (error) {
    console.error('❌ Error adding faculty member:', error);
    return {
      success: false,
      message: 'Failed to add faculty member: ' + error.message
    };
  }
};

// Alternative: Direct Firebase Console method
/**
 * To add faculty directly via Firebase Console:
 * 
 * 1. Go to: https://console.firebase.google.com/project/nmims-labpulse/database
 * 2. Navigate to Realtime Database
 * 3. Click on "faculty" node (or create it if it doesn't exist)
 * 4. Click the "+" button to add a new child
 * 5. Enter the following data:
 * 
 * Path: faculty/40004803
 * 
 * Data (JSON):
 * {
 *   "id": "40004803",
 *   "password": "123456",
 *   "name": "Faculty 40004803",
 *   "email": "40004803@nmims.edu",
 *   "department": "Computer Engineering",
 *   "createdAt": 1707350400000
 * }
 */
