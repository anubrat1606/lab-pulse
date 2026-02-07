# Bulk Student Import Guide

## Overview
This guide explains how to import multiple students into the Lab-Pulse system at once using CSV files.

## Accessing Bulk Import

1. Login as **Faculty**
2. Click on **"Import Students"** button on the dashboard
3. You'll see the Bulk Import Students page

## CSV File Format

### Required Columns (in order):
1. `sapId` - Student's SAP ID (unique identifier)
2. `name` - Student's full name
3. `year` - Academic year (1, 2, 3, or 4)
4. `semester` - Current semester (1-8)
5. `course` - Course code (CE, CSDS, etc.)
6. `division` - Division (A, B, C, or D)
7. `section` - Section (1 or 2)
8. `password` - Login password (optional, defaults to "123456")

### Sample CSV Content:
```csv
sapId,name,year,semester,course,division,section,password
70572500059,Rishit Sharma,2,3,CE,A,1,123456
70572500060,Priya Patel,2,3,CE,A,1,123456
70572500061,Rahul Kumar,2,3,CE,A,2,123456
70572500062,Ananya Singh,2,3,CE,B,1,123456
70572500063,Amit Verma,2,3,CE,B,2,123456
```

## Step-by-Step Instructions

### 1. Download Sample CSV
- Click **"Download Sample CSV"** button
- This will download a template file with the correct format
- Open it in Excel, Google Sheets, or any text editor

### 2. Fill in Student Data
- Replace the sample data with your actual student information
- Ensure all required fields are filled
- Keep the header row intact
- Save the file as CSV format

### 3. Upload and Import
- Click **"Choose File"** and select your CSV file
- Click **"Import Students"** button
- Wait for the import to complete

### 4. Review Results
- The system will show:
  - ✓ Number of successfully imported students
  - ✗ Number of failed imports
  - Detailed error messages for any failures

## Important Notes

- **SAP IDs must be unique** - Duplicate SAP IDs will overwrite existing records
- **All fields are required** except password (defaults to "123456")
- **Year values**: 1, 2, 3, or 4
- **Semester values**: 1-8 (based on year)
- **Division values**: A, B, C, or D
- **Section values**: 1 or 2
- **Course codes**: CE (Computer Engineering), CSDS (Computer Science & Data Science)

## Common Errors and Solutions

### Error: "Missing required fields"
**Solution**: Ensure all columns are filled for each student

### Error: "SAP ID already registered"
**Solution**: This will update the existing student's information

### Error: "Invalid year/semester"
**Solution**: Check that year is 1-4 and semester matches the year

## After Import

Once students are imported:
1. They can login using their SAP ID and password
2. They must complete their profile (if any fields are missing)
3. They will see lab sessions for their specific:
   - Year
   - Division
   - Section
   - Semester

## Faculty Benefits

When creating a lab session, faculty can:
- Select specific year, division, section, and semester
- Only students matching ALL criteria will see the session
- View list of students in that section (coming soon)

## Security

- Default password is "123456"
- **Recommend students change their password after first login**
- Passwords are stored in Firebase (consider adding encryption in production)

## Example Use Cases

### Scenario 1: Import entire class
Create a CSV with all students from Year 2, Semester 3, Division A, Section 1

### Scenario 2: Import multiple sections
Include students from different sections in the same CSV file

### Scenario 3: Update student information
Re-import with same SAP IDs but updated information (year, division, etc.)

## Tips for Large Imports

- Test with a small batch first (5-10 students)
- Keep a backup of your CSV file
- Import during off-peak hours
- Check for typos in SAP IDs before importing

## Support

If you encounter issues:
1. Check the error messages in the import results
2. Verify your CSV format matches the sample
3. Ensure all required fields are present
4. Contact system administrator if problems persist
