import { db, ref, set } from '../firebase';

/**
 * Utility function to add demo faculty members
 * Run this once to populate the database with demo faculty
 */
export const addDemoFaculty = async () => {
  const faculty = [
    {
      id: '6304857',
      name: 'Dr. Priya Sharma',
      password: '123456',
      email: 'priya.sharma@nmims.edu',
      department: 'Computer Engineering',
      createdAt: Date.now()
    },
    {
      id: '6304858',
      name: 'Prof. Rahul Kumar',
      password: '123456',
      email: 'rahul.kumar@nmims.edu',
      department: 'Computer Science & DS',
      createdAt: Date.now()
    }
  ];

  const results = [];
  
  for (const member of faculty) {
    try {
      await set(ref(db, `faculty/${member.id}`), member);
      results.push({ success: true, id: member.id, name: member.name });
      console.log(`✓ Added faculty: ${member.name} (${member.id})`);
    } catch (err) {
      results.push({ success: false, id: member.id, error: err.message });
      console.error(`✗ Failed to add faculty ${member.id}:`, err);
    }
  }
  
  return results;
};

// To use this, open browser console and run:
// import { addDemoFaculty } from './utils/addDemoFaculty';
// addDemoFaculty().then(results => console.log('Results:', results));
