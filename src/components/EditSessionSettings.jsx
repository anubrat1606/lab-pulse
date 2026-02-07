import React, { useState, useEffect } from 'react';
import { updateSessionSettings, uploadFile } from '../firebase';
import { curriculum, getSubjectsForYear } from '../data/curriculum';

const EditSessionSettings = ({ session, onBack, onUpdate }) => {
  const [formData, setFormData] = useState({
    title: session.title || '',
    year: session.year || '',
    semester: session.semester || '',
    division: session.division || '',
    section: session.section || '',
    referenceFileUrl: session.referenceFileUrl || ''
  });
  const [tasks, setTasks] = useState(
    session.tasks ? Object.values(session.tasks).sort((a, b) => a.taskNumber - b.taskNumber) : []
  );
  const [availableSemesters, setAvailableSemesters] = useState([]);
  const [newReferenceFile, setNewReferenceFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (formData.year) {
      setAvailableSemesters(getSubjectsForYear(parseInt(formData.year)));
    }
  }, [formData.year]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const newFormData = { ...formData, [name]: value };
    
    // Reset semester if year changes
    if (name === 'year') {
      newFormData.semester = '';
    }
    
    setFormData(newFormData);
  };

  const handleFileChange = (e) => {
    setNewReferenceFile(e.target.files[0]);
  };

  const updateTask = (index, field, value) => {
    const newTasks = [...tasks];
    newTasks[index][field] = value;
    setTasks(newTasks);
  };

  const handleTaskFileChange = (index, file) => {
    const newTasks = [...tasks];
    newTasks[index].newReferenceFile = file;
    setTasks(newTasks);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validate all required fields
      if (!formData.title.trim()) {
        setError('Title is required');
        setLoading(false);
        return;
      }
      if (!formData.year || !formData.semester || !formData.division || !formData.section) {
        setError('All fields are required');
        setLoading(false);
        return;
      }

      const updates = {
        title: formData.title.trim(),
        year: parseInt(formData.year),
        semester: parseInt(formData.semester),
        division: formData.division,
        section: formData.section
      };

      // Upload new reference file if provided
      if (newReferenceFile) {
        const path = `sessions/${Date.now()}_${newReferenceFile.name}`;
        const fileUrl = await uploadFile(newReferenceFile, path);
        updates.referenceFileUrl = fileUrl;
      }

      // Update tasks if session has individual tasks
      if (session.submissionMode === 'individual' && tasks.length > 0) {
        const tasksObject = {};
        for (const task of tasks) {
          let taskReferenceFileUrl = task.referenceFileUrl;
          
          // Upload new task reference file if provided
          if (task.newReferenceFile) {
            const path = `sessions/${Date.now()}_task${task.taskNumber}_${task.newReferenceFile.name}`;
            taskReferenceFileUrl = await uploadFile(task.newReferenceFile, path);
          }
          
          tasksObject[task.taskId] = {
            taskId: task.taskId,
            taskNumber: task.taskNumber,
            title: task.title.trim(),
            description: task.description?.trim() || null,
            referenceFileUrl: taskReferenceFileUrl
          };
        }
        updates.tasks = tasksObject;
      }

      await updateSessionSettings(session.sessionId, updates);
      
      setSuccess('Session settings updated successfully!');
      setTimeout(() => {
        onUpdate({ ...session, ...updates });
      }, 1500);
    } catch (err) {
      setError('Failed to update settings: ' + err.message);
    }

    setLoading(false);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000,
      padding: '1rem'
    }}>
      <div className="card" style={{ maxWidth: '500px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div className="card-header" style={{ margin: 0 }}>Edit Session Settings</div>
          <button 
            type="button"
            onClick={onBack}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'var(--text-secondary)', 
              cursor: 'pointer', 
              fontSize: '1.5rem',
              padding: '0 0.5rem'
            }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Experiment Title</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className="form-input"
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Year</label>
              <select
                name="year"
                value={formData.year}
                onChange={handleChange}
                className="form-select"
                required
              >
                <option value="">Select year...</option>
                {curriculum.years.map(y => (
                  <option key={y.id} value={y.id}>{y.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Semester</label>
              <select
                name="semester"
                value={formData.semester}
                onChange={handleChange}
                className="form-select"
                required
                disabled={!formData.year}
              >
                <option value="">Select semester...</option>
                {availableSemesters.map(s => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Division</label>
              <select
                name="division"
                value={formData.division}
                onChange={handleChange}
                className="form-select"
                required
              >
                <option value="">Select division...</option>
                {curriculum.divisions.map(d => (
                  <option key={d.id} value={d.id}>{d.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Section</label>
              <select
                name="section"
                value={formData.section}
                onChange={handleChange}
                className="form-select"
                required
                disabled={!formData.division}
              >
                <option value="">Select section...</option>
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
          </div>

          <div className="form-group">
            <label className="form-label">Current Reference File</label>
            {formData.referenceFileUrl ? (
              <a 
                href={formData.referenceFileUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ color: 'var(--maroon)', display: 'block', marginBottom: '0.5rem' }}
              >
                View Current File
              </a>
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No reference file uploaded</p>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Upload New Reference File (Optional)</label>
            <div 
              className="file-upload"
              onClick={() => document.getElementById('newRefFile').click()}
            >
              {newReferenceFile ? (
                <span>{newReferenceFile.name}</span>
              ) : (
                <span style={{ color: 'var(--text-secondary)' }}>
                  Click to upload new reference file
                </span>
              )}
            </div>
            <input
              type="file"
              id="newRefFile"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>

          {/* Edit Individual Tasks */}
          {session.submissionMode === 'individual' && tasks.length > 0 && (
            <div className="form-group">
              <label className="form-label">Edit Tasks</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {tasks.map((task, index) => (
                  <div 
                    key={task.taskId}
                    style={{
                      background: 'var(--bg-light)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      padding: '1rem'
                    }}
                  >
                    <div style={{ marginBottom: '0.75rem' }}>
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
                    </div>
                    
                    <div style={{ marginBottom: '0.75rem' }}>
                      <label style={{ 
                        display: 'block', 
                        fontSize: '0.75rem', 
                        color: 'var(--text-secondary)',
                        marginBottom: '0.25rem',
                        fontWeight: '500'
                      }}>
                        Title
                      </label>
                      <input
                        type="text"
                        value={task.title}
                        onChange={(e) => updateTask(index, 'title', e.target.value)}
                        className="form-input"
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
                        Description
                      </label>
                      <textarea
                        value={task.description || ''}
                        onChange={(e) => updateTask(index, 'description', e.target.value)}
                        className="form-input"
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
                        Reference File
                      </label>
                      {task.referenceFileUrl && !task.newReferenceFile && (
                        <a 
                          href={task.referenceFileUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          style={{ 
                            color: 'var(--maroon)', 
                            fontSize: '0.85rem',
                            display: 'block',
                            marginBottom: '0.5rem'
                          }}
                        >
                          View Current File
                        </a>
                      )}
                      <div 
                        className="file-upload"
                        onClick={() => document.getElementById(`taskFile${index}`).click()}
                        style={{ fontSize: '0.875rem', padding: '0.5rem' }}
                      >
                        {task.newReferenceFile ? (
                          <span>{task.newReferenceFile.name}</span>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)' }}>
                            Click to upload new reference file
                          </span>
                        )}
                      </div>
                      <input
                        type="file"
                        id={`taskFile${index}`}
                        style={{ display: 'none' }}
                        onChange={(e) => handleTaskFileChange(index, e.target.files[0])}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div style={{ 
              background: 'var(--error-bg)', 
              color: 'var(--error)', 
              padding: '1rem', 
              borderRadius: '8px',
              marginBottom: '1rem'
            }}>
              {error}
            </div>
          )}

          {success && (
            <div style={{ 
              background: 'var(--success-bg)', 
              color: 'var(--success)', 
              padding: '1rem', 
              borderRadius: '8px',
              marginBottom: '1rem'
            }}>
              {success}
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button 
              type="button"
              className="btn btn-secondary" 
              onClick={onBack}
              disabled={loading}
              style={{ flex: 1 }}
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="btn btn-primary" 
              disabled={loading || !formData.title.trim() || !formData.year || !formData.semester || !formData.division || !formData.section}
              style={{ flex: 1 }}
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditSessionSettings;
