import React, { useState } from 'react';
import { updateFaculty } from '../firebase';

const FacultyProfile = ({ user, onBack, onUpdate }) => {
  const [formData, setFormData] = useState({
    name: user.name || '',
    email: user.email || '',
    department: user.department || ''
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPasswordChange, setShowPasswordChange] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      if (!formData.name.trim()) {
        setError('Name is required');
        setLoading(false);
        return;
      }

      const updateData = {
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        department: formData.department.trim() || null
      };

      await updateFaculty(user.id, updateData);

      setSuccess('Profile updated successfully!');
      setTimeout(() => {
        onUpdate({
          ...user,
          ...updateData
        });
      }, 1500);
    } catch (err) {
      setError('Failed to update profile: ' + err.message);
    }
    setLoading(false);
  };

  const handlePasswordChange = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validate current password
      if (passwordData.currentPassword !== user.password) {
        setError('Current password is incorrect');
        setLoading(false);
        return;
      }

      // Validate new password
      if (passwordData.newPassword.length < 6) {
        setError('New password must be at least 6 characters');
        setLoading(false);
        return;
      }

      if (passwordData.newPassword !== passwordData.confirmPassword) {
        setError('New passwords do not match');
        setLoading(false);
        return;
      }

      await updateFaculty(user.id, { password: passwordData.newPassword });

      setSuccess('Password changed successfully!');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setShowPasswordChange(false);
      
      setTimeout(() => {
        onUpdate({
          ...user,
          password: passwordData.newPassword
        });
      }, 1500);
    } catch (err) {
      setError('Failed to change password: ' + err.message);
    }
    setLoading(false);
  };

  return (
    <div className="fade-in" style={{ width: '100%', maxWidth: '500px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ margin: 0 }}>Faculty Profile</h2>
        <button className="btn btn-outline" onClick={onBack}>← Back</button>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Profile Information</div>
        
        <div style={{ marginBottom: '1rem' }}>
          <p><strong>Faculty ID:</strong> {user.id}</p>
        </div>
      </div>

      {success && (
        <div style={{
          background: 'rgba(76, 175, 80, 0.1)',
          border: '2px solid var(--success)',
          borderRadius: '4px',
          padding: '1rem',
          marginBottom: '1rem',
          color: 'var(--success)'
        }}>
          {success}
        </div>
      )}

      {error && (
        <div style={{
          background: 'rgba(244, 67, 54, 0.1)',
          border: '2px solid var(--error)',
          borderRadius: '4px',
          padding: '1rem',
          marginBottom: '1rem',
          color: 'var(--error)'
        }}>
          {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">Update Profile Details</div>

        <form onSubmit={handleUpdate}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="form-input"
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email (Optional)</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="form-input"
              placeholder="Enter your email"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Department (Optional)</label>
            <select
              name="department"
              value={formData.department}
              onChange={handleChange}
              className="form-select"
            >
              <option value="">Select department...</option>
              <option value="Computer Engineering">Computer Engineering</option>
              <option value="Computer Science & DS">Computer Science & DS</option>
              <option value="Information Technology">Information Technology</option>
              <option value="Electronics">Electronics</option>
              <option value="Mechanical">Mechanical</option>
              <option value="Civil">Civil</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onBack}
              disabled={loading}
              style={{ flex: 1 }}
            >
              ← Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !formData.name.trim()}
              style={{ flex: 1 }}
            >
              {loading ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Change Password</div>
        
        {!showPasswordChange ? (
          <button
            className="btn btn-outline"
            onClick={() => setShowPasswordChange(true)}
            style={{ width: '100%' }}
          >
            Change Password
          </button>
        ) : (
          <>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                value={passwordData.currentPassword}
                onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                className="form-input"
                placeholder="Enter current password"
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                className="form-input"
                placeholder="Enter new password (min 6 characters)"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                value={passwordData.confirmPassword}
                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                className="form-input"
                placeholder="Confirm new password"
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                className="btn btn-outline"
                onClick={() => {
                  setShowPasswordChange(false);
                  setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                }}
                disabled={loading}
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handlePasswordChange}
                disabled={loading || !passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword}
                style={{ flex: 1 }}
              >
                {loading ? 'Changing...' : 'Change Password'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default FacultyProfile;
