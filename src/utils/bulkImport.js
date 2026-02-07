import { db, ref, set } from '../firebase';

/**
 * Bulk import students from CSV or JSON
 * CSV Format: sapId,name,year,semester,course,division,section,password
 * JSON Format: Array of student objects
 */

export const parseCSV = (csvText) => {
  const lines = csvText.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  
  const students = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim());
    const student = {};
    headers.forEach((header, index) => {
      student[header] = values[index];
    });
    students.push(student);
  }
  
  return students;
};

export const importStudents = async (students) => {
  const results = {
    success: 0,
    failed: 0,
    errors: []
  };
  
  for (const student of students) {
    try {
      // Validate required fields
      if (!student.sapId || !student.name || !student.year || !student.semester || 
          !student.course || !student.division || !student.section) {
        results.failed++;
        results.errors.push(`Missing required fields for ${student.sapId || 'unknown'}`);
        continue;
      }
      
      const studentData = {
        sapId: student.sapId,
        name: student.name,
        year: parseInt(student.year),
        semester: parseInt(student.semester),
        course: student.course,
        division: student.division,
        section: student.section,
        rollNumber: student.rollNumber || null,
        password: student.password || '123456', // Default password
        createdAt: Date.now()
      };
      
      await set(ref(db, `students/${student.sapId}`), studentData);
      results.success++;
    } catch (err) {
      results.failed++;
      results.errors.push(`Failed to import ${student.sapId}: ${err.message}`);
    }
  }
  
  return results;
};

export const generateSampleCSV = () => {
  return `sapId,name,year,semester,course,division,section,password
70572500059,Rishit Sharma,2,3,CE,A,A1,123456
70572500060,Priya Patel,2,3,CE,A,A1,123456
70572500061,Rahul Kumar,2,3,CE,A,A2,123456
70572500062,Ananya Singh,2,3,CE,B,B1,123456`;
};
