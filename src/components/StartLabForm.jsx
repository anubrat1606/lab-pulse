import React, { useState } from 'react';
import { createSession, uploadFile, getAllActiveSessions, getStudentsBySection } from '../firebase';
import { curriculum, getSubjectsForYear, getSubjectsForSemester } from '../data/curriculum';

const StartLabForm = ({ user, onBack, onSessionCreated }) => {
  const [formData, setFormData] = useState({
    labId: '',
    year: '',
    division: '',
    section: '',
    semester: '',
    subject: '',
    title: '',
    startTime: '',
    endTime: '',
    assignmentCount: 1,
  });
  const [referenceFile, setReferenceFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availableSemesters, setAvailableSemesters] = useState([]);
  const [availableSubjects, setAvailableSubjects] = useState([]);

  const [activeLabIds, setActiveLabIds] = useState([]);
  
  // Student list preview
  const [studentList, setStudentList] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  
  // Task assignment system state
  const [submissionMode, setSubmissionMode] = useState('single');
  const [tasks, setTasks] = useState([
    { taskNumber: 1, title: '', description: '', referenceFile: null }
  ]);

  const labs = [
    { id: 'lab1', name: 'Lab 1 (3rd Floor)' },
    { id: 'lab2', name: 'Lab 2 (3rd Floor)' },
    { id: 'lab3', name: 'Lab 3 (3rd Floor)' },
    { id: 'lab4', name: 'Lab 4 (4th Floor)' },
    { id: 'lab5', name: 'Lab 5 (4th Floor)' },
    { id: 'lab6', name: 'Lab 6 (4th Floor)' },
    { id: 'hpc', name: 'HPC Lab' }
  ];

  React.useEffect(() => {
    const fetchActiveSessions = async () => {
      try {
        const sessions = await getAllActiveSessions();
        console.log('Active sessions:', sessions);
        const labIds = sessions.map(s => s.labId);
        console.log('Occupied lab IDs:', labIds);
        setActiveLabIds(labIds);
      } catch (err) {
        console.error('Error fetching active sessions:', err);
      }
    };
    fetchActiveSessions();
    
    // Refresh every 10 seconds to keep lab status updated
    const interval = setInterval(fetchActiveSessions, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const newFormData = { ...formData, [name]: value };

    // When year changes, update available semesters and reset semester/subject
    if (name === 'year' && value) {
      const semesters = getSubjectsForYear(parseInt(value));
      setAvailableSemesters(semesters);
      newFormData.semester = '';
      newFormData.subject = '';
      setAvailableSubjects([]);
      setStudentList([]);
    }

    // When division changes, reset section
    if (name === 'division') {
      newFormData.section = '';
      setStudentList([]);
    }

    // When semester changes, update available subjects
    if (name === 'semester' && value) {
      const subjects = getSubjectsForSemester(parseInt(newFormData.year), parseInt(value));
      setAvailableSubjects(subjects);
      newFormData.subject = '';
      setStudentList([]);
    }

    // When division or section changes, load student list
    if ((name === 'division' || name === 'section' || name === 'year' || name === 'semester') && 
        newFormData.year && newFormData.semester && newFormData.division && newFormData.section) {
      loadStudentList(parseInt(newFormData.year), parseInt(newFormData.semester), newFormData.division, newFormData.section);
    }

    setFormData(newFormData);
  };

  const loadStudentList = async (year, semester, division, section) => {
    setLoadingStudents(true);
    try {
      console.log('Loading students for:', { year, semester, division, section });
      const students = await getStudentsBySection(year, semester, division, section);
      console.log('Found students:', students);
      setStudentList(students);
    } catch (err) {
      console.error('Error loading students:', err);
      setStudentList([]);
    }
    setLoadingStudents(false);
  };

  // Task management functions
  const addTask = () => {
    if (tasks.length < 10) {
      setTasks([...tasks, { 
        taskNumber: tasks.length + 1, 
        title: '', 
        description: '',
        referenceFile: null
      }]);
    }
  };

  const removeTask = (index) => {
    if (tasks.length > 1) {
      const newTasks = tasks.filter((_, i) => i !== index);
      // Renumber tasks after removal
      const renumberedTasks = newTasks.map((task, i) => ({
        ...task,
        taskNumber: i + 1
      }));
      setTasks(renumberedTasks);
    }
  };

  const updateTask = (index, field, value) => {
    const newTasks = [...tasks];
    newTasks[index][field] = value;
    setTasks(newTasks);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Validation
      if (!formData.labId || !formData.year || !formData.division || !formData.section || !formData.semester || !formData.subject || !formData.title) {
        setError('Please fill in all required fields');
        setLoading(false);
        return;
      }

      // Validate start and end time are provided
      if (!formData.startTime || !formData.endTime) {
        setError('Start time and end time are required');
        setLoading(false);
        return;
      }

      // Validate time range
      if (formData.startTime && formData.endTime && formData.endTime <= formData.startTime) {
        setError('End time must be after start time');
        setLoading(false);
        return;
      }

      // Validate tasks for individual mode
      if (submissionMode === 'individual') {
        // Check that all tasks have titles
        if (tasks.some(t => t.title.trim() === '')) {
          setError('All tasks must have a title');
          setLoading(false);
          return;
        }
        
        // Validate task count (1-10)
        if (tasks.length < 1 || tasks.length > 10) {
          setError('Please create between 1 and 10 tasks');
          setLoading(false);
          return;
        }
      }

      let referenceFileUrl = null;
      if (referenceFile) {
        const path = `sessions/${Date.now()}_${referenceFile.name}`;
        referenceFileUrl = await uploadFile(referenceFile, path);
      }

      // Create tasks object for individual mode
      let tasksObject = {};
      if (submissionMode === 'individual') {
        for (const task of tasks) {
          const taskId = `task_${task.taskNumber}`;
          
          // Upload reference file for this task if provided
          let taskReferenceFileUrl = null;
          if (task.referenceFile) {
            const path = `sessions/${Date.now()}_task${task.taskNumber}_${task.referenceFile.name}`;
            taskReferenceFileUrl = await uploadFile(task.referenceFile, path);
          }
          
          tasksObject[taskId] = {
            taskId,
            taskNumber: task.taskNumber,
            title: task.title.trim(),
            description: task.description.trim() || null,
            referenceFileUrl: taskReferenceFileUrl
          };
        }
      }

      const sessionData = {
        ...formData,
        year: parseInt(formData.year),
        division: formData.division,
        section: formData.section,
        semester: parseInt(formData.semester),
        facultyId: user.id,
        facultyName: user.name,
        referenceFileUrl,
        submissionMode,
        tasks: submissionMode === 'individual' ? tasksObject : {},
        assignmentCount: submissionMode === 'individual' ? tasks.length : parseInt(formData.assignmentCount)
      };

      const sessionId = await createSession(sessionData);
      onSessionCreated({ ...sessionData, sessionId });
    } catch (err) {
      setError('Failed to start lab: ' + err.message);
    }
    setLoading(false);
  };

  return (
    <div className="card fade-in" style={{ width: '100%', maxWidth: '500px' }}>
      <div className="card-header">Start New Lab Session</div>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Select Lab *</label>
          <select 
            name="labId" 
            value={formData.labId} 
            onChange={handleChange}
            className="form-select"
            required
          >
            <option value="">Choose a lab...</option>
            {labs.map(lab => {
              const isOccupied = activeLabIds.includes(lab.id);
              return (
                <option key={lab.id} value={lab.id} disabled={isOccupied}>
                  {lab.name} {isOccupied ? '(Occupied)' : '(Available)'}
                </option>
              );
            })}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Year *</label>
          <select 
            name="year" 
            value={formData.year} 
            onChange={handleChange}
            className="form-select"
            required
          >
            <option value="">Choose a year...</option>
            {curriculum.years.map(y => (
              <option key={y.id} value={y.id}>{y.label}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Division *</label>
          <select 
            name="division" 
            value={formData.division} 
            onChange={handleChange}
            className="form-select"
            required
          >
            <option value="">Choose a division...</option>
            {curriculum.divisions.map(d => (
              <option key={d.id} value={d.id}>{d.label}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Section *</label>
          <select 
            name="section" 
            value={formData.section} 
            onChange={handleChange}
            className="form-select"
            required
            disabled={!formData.division}
          >
            <option value="">Choose a section...</option>
            {formData.division === 'A' && (
              <>
                <option value="A1">Section A1</option>
                <option value="A2">Section A2</option>
              </>
            )}
            {formData.division === 'B' && (
              <>
                <option value="B1">Section B1</option>
                <option value="B2">Section B2</option>
              </>
            )}
            {formData.division === 'C' && (
              <>
                <option value="C1">Section C1</option>
                <option value="C2">Section C2</option>
              </>
            )}
            {formData.division === 'D' && (
              <>
                <option value="D1">Section D1</option>
                <option value="D2">Section D2</option>
              </>
            )}
          </select>
        </div>

        {/* Student List Preview */}
        {formData.year && formData.semester && formData.division && formData.section && (
          <div style={{ 
            background: 'var(--bg-light)', 
            padding: '1rem', 
            borderRadius: '8px',
            marginBottom: '1rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <strong style={{ fontSize: '0.9rem' }}>Students in this section:</strong>
              <span style={{ 
                background: 'var(--maroon)', 
                color: 'white', 
                padding: '0.25rem 0.75rem', 
                borderRadius: '12px',
                fontSize: '0.85rem',
                fontWeight: '600'
              }}>
                {studentList.length} students
              </span>
            </div>
            {loadingStudents ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Loading students...</p>
            ) : studentList.length === 0 ? (
              <p style={{ color: 'var(--warning)', fontSize: '0.85rem' }}>
                No students found in this section. Students need to register first.
              </p>
            ) : (
              <div style={{ 
                maxHeight: '150px', 
                overflowY: 'auto', 
                marginTop: '0.5rem',
                fontSize: '0.85rem'
              }}>
                {studentList.map((student, idx) => (
                  <div key={student.sapId} style={{ 
                    padding: '0.5rem', 
                    borderBottom: idx < studentList.length - 1 ? '1px solid var(--border-color)' : 'none'
                  }}>
                    {student.name} ({student.sapId})
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Semester *</label>
          <select 
            name="semester" 
            value={formData.semester} 
            onChange={handleChange}
            className="form-select"
            required
            disabled={!formData.year}
          >
            <option value="">Choose a semester...</option>
            {availableSemesters.map(s => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Subject *</label>
          <select 
            name="subject" 
            value={formData.subject} 
            onChange={handleChange}
            className="form-select"
            required
            disabled={!formData.semester}
          >
            <option value="">Choose a subject...</option>
            {availableSubjects.map(subject => (
              <option key={subject} value={subject}>
                {curriculum.subjectMap[subject]?.label || subject}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Experiment Title *</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            className="form-input"
            placeholder="e.g., Implementation of Binary Search Tree"
            required
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Start Time *</label>
            <input
              type="time"
              name="startTime"
              value={formData.startTime}
              onChange={handleChange}
              className="form-input"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">End Time *</label>
            <input
              type="time"
              name="endTime"
              value={formData.endTime}
              onChange={handleChange}
              className="form-input"
              required
            />
          </div>
        </div>
        {formData.startTime && formData.endTime && formData.endTime <= formData.startTime && (
          <p style={{ color: 'var(--error)', fontSize: '0.85rem', marginTop: '-0.5rem' }}>
            End time must be after start time
          </p>
        )}

        {/* Submission Mode Selector */}
        <div className="form-group">
          <label className="form-label">Submission Mode *</label>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="radio"
                name="submissionMode"
                value="single"
                checked={submissionMode === 'single'}
                onChange={(e) => setSubmissionMode(e.target.value)}
                style={{ marginRight: '0.5rem' }}
              />
              <span>Single Submission</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="radio"
                name="submissionMode"
                value="individual"
                checked={submissionMode === 'individual'}
                onChange={(e) => setSubmissionMode(e.target.value)}
                style={{ marginRight: '0.5rem' }}
              />
              <span>Individual Tasks</span>
            </label>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-light)', marginTop: '0.25rem' }}>
            {submissionMode === 'single' 
              ? 'Students submit once for the entire session' 
              : 'Students submit separately for each task'}
          </p>
        </div>

        {/* Task Creation UI - Only show for Individual Tasks mode */}
        {submissionMode === 'individual' && (
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <label className="form-label" style={{ marginBottom: 0 }}>
                Tasks ({tasks.length}/10)
              </label>
              <button
                type="button"
                className="btn btn-outline"
                onClick={addTask}
                disabled={tasks.length >= 10}
                style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
              >
                + Add Task
              </button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {tasks.map((task, index) => (
                <div 
                  key={index}
                  style={{
                    background: 'var(--bg-light)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    padding: '1rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <span style={{ 
                      background: 'var(--maroon)', 
                      color: 'white', 
                      padding: '0.25rem 0.75rem', 
                      borderRadius: '4px',
                      fontSize: '0.875rem',
                      fontWeight: '600'
                    }}>
                      Task {task.taskNumber}
                    </span>
                    {tasks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTask(index)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--error)',
                          cursor: 'pointer',
                          fontSize: '1.25rem',
                          padding: '0.25rem 0.5rem'
                        }}
                        title="Remove task"
                      >
                        ×
                      </button>
                    )}
                  </div>
                  
                  <div style={{ marginBottom: '0.75rem' }}>
                    <label style={{ 
                      display: 'block', 
                      fontSize: '0.75rem', 
                      color: 'var(--text-secondary)',
                      marginBottom: '0.25rem',
                      fontWeight: '500'
                    }}>
                      Title *
                    </label>
                    <input
                      type="text"
                      value={task.title}
                      onChange={(e) => updateTask(index, 'title', e.target.value)}
                      className="form-input"
                      placeholder="e.g., Implement sorting algorithm"
                      style={{ fontSize: '0.875rem' }}
                    />
                  </div>
                  
                  <div style={{ marginBottom: '0.75rem' }}>
                    <label style={{ 
                      display: 'block', 
                      fontSize: '0.75rem', 
                      color: 'var(--text-secondary)',
                      marginBottom: '0.25rem',
                      fontWeight: '500'
                    }}>
                      Description (Optional)
                    </label>
                    <textarea
                      value={task.description}
                      onChange={(e) => updateTask(index, 'description', e.target.value)}
                      className="form-input"
                      placeholder="Additional details about this task..."
                      rows="2"
                      style={{ fontSize: '0.875rem', resize: 'vertical' }}
                    />
                  </div>
                  
                  <div>
                    <label style={{ 
                      display: 'block', 
                      fontSize: '0.75rem', 
                      color: 'var(--text-secondary)',
                      marginBottom: '0.25rem',
                      fontWeight: '500'
                    }}>
                      Reference File (Optional)
                    </label>
                    <div 
                      className="file-upload"
                      onClick={() => document.getElementById(`taskFile${index}`).click()}
                      style={{ fontSize: '0.875rem', padding: '0.5rem' }}
                    >
                      {task.referenceFile ? (
                        <span>{task.referenceFile.name}</span>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)' }}>
                          Click to upload reference file for this task
                        </span>
                      )}
                    </div>
                    <input
                      type="file"
                      id={`taskFile${index}`}
                      style={{ display: 'none' }}
                      onChange={(e) => updateTask(index, 'referenceFile', e.target.files[0])}
                    />
                  </div>
                </div>
              ))}
            </div>
            
            {tasks.length === 0 && (
              <p style={{ color: 'var(--error)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                Please add at least one task
              </p>
            )}
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Reference File (Optional)</label>
          <div 
            className="file-upload"
            onClick={() => document.getElementById('refFile').click()}
          >
            {referenceFile ? (
              <span>{referenceFile.name}</span>
            ) : (
              <span style={{ color: 'var(--text-secondary)' }}>
                Click to upload reference material
              </span>
            )}
          </div>
          <input
            type="file"
            id="refFile"
            style={{ display: 'none' }}
            onChange={(e) => setReferenceFile(e.target.files[0])}
          />
        </div>

        {error && <p style={{ color: 'var(--error)', marginBottom: '1rem' }}>{error}</p>}

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            type="button" 
            className="btn btn-secondary" 
            onClick={onBack}
            style={{ flex: 1 }}
          >
            ← Back
          </button>
          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={loading}
            style={{ flex: 1 }}
          >
            {loading ? 'Starting...' : 'Start Lab'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default StartLabForm;
