import React, { useState } from 'react';
import { parseCSV, importStudents, generateSampleCSV } from '../utils/bulkImport';

const BulkImportStudents = ({ onBack }) => {
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setError('');
    setResult(null);
  };

  const handleImport = async () => {
    if (!file) {
      setError('Please select a CSV file');
      return;
    }

    setImporting(true);
    setError('');
    setResult(null);

    try {
      const text = await file.text();
      const students = parseCSV(text);
      
      if (students.length === 0) {
        setError('No students found in CSV file');
        setImporting(false);
        return;
      }

      const importResult = await importStudents(students);
      setResult(importResult);
    } catch (err) {
      setError('Import failed: ' + err.message);
    }

    setImporting(false);
  };

  const downloadSample = () => {
    const csv = generateSampleCSV();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_students.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fade-in" style={{ width: '100%', maxWidth: '600px' }}>
      <div className="card">
        <div className="card-header">Bulk Import Students</div>

        <div style={{ marginBottom: '1.5rem' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Upload a CSV file to import multiple students at once.
          </p>
          
          <button 
            className="btn btn-outline" 
            onClick={downloadSample}
            style={{ width: '100%', marginBottom: '1rem' }}
          >
            Download Sample CSV
          </button>

          <div className="form-group">
            <label className="form-label">CSV File</label>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="form-input"
            />
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              Format: sapId, name, year, semester, course, division, section, password
            </p>
          </div>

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

          {result && (
            <div style={{ 
              background: result.failed === 0 ? 'var(--success-bg)' : 'var(--warning-bg)', 
              padding: '1rem', 
              borderRadius: '8px',
              marginBottom: '1rem'
            }}>
              <p style={{ fontWeight: '600', marginBottom: '0.5rem' }}>Import Complete</p>
              <p>✓ Successfully imported: {result.success}</p>
              <p>✗ Failed: {result.failed}</p>
              {result.errors.length > 0 && (
                <div style={{ marginTop: '0.5rem' }}>
                  <p style={{ fontWeight: '600' }}>Errors:</p>
                  <ul style={{ marginLeft: '1.5rem', fontSize: '0.85rem' }}>
                    {result.errors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <button
            className="btn btn-primary"
            onClick={handleImport}
            disabled={!file || importing}
            style={{ width: '100%' }}
          >
            {importing ? 'Importing...' : 'Import Students'}
          </button>
        </div>

        <button 
          className="btn btn-outline" 
          onClick={onBack}
          style={{ width: '100%' }}
        >
          ← Back to Dashboard
        </button>
      </div>
    </div>
  );
};

export default BulkImportStudents;
