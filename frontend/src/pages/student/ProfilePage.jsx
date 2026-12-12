import { useState } from 'react';
import { Save, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        institution: institution.trim(),
        bio: bio.trim(),
      };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      await updateProfile(payload);
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 680, display: 'grid', gap: 22 }}>
      <div className="card card-padded">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ fontSize: '1.25rem' }}>Account Profile</h2>
            <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.88rem' }}>
              Member since {formatDate(user?.createdAt)}
            </p>
          </div>
          <span className="badge badge-primary">
            <Shield size={13} />
            <span style={{ textTransform: 'capitalize' }}>{user?.role}</span>
          </span>
        </div>

        <form onSubmit={handleSaveProfile} style={{ display: 'grid', gap: 16 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="prof-name">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-email">
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              className="form-input"
              value={user?.email || ''}
              disabled
              style={{ background: 'var(--color-surface-subtle)', cursor: 'not-allowed' }}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-inst">
              Institution / Organization
            </label>
            <input
              id="prof-inst"
              type="text"
              className="form-input"
              placeholder="e.g. State University"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-bio">
              Bio
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              className="form-textarea"
              placeholder="Share your learning goals or academic track..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div
            style={{
              paddingTop: 14,
              marginTop: 4,
              borderTop: '1px solid var(--color-border)',
              display: 'grid',
              gap: 14,
            }}
          >
            <h3 style={{ fontSize: '1rem' }}>Change Password (Optional)</h3>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="prof-cur-pw">
                  Current Password
                </label>
                <input
                  id="prof-cur-pw"
                  type="password"
                  className="form-input"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-new-pw">
                  New Password
                </label>
                <input
                  id="prof-new-pw"
                  type="password"
                  className="form-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                />
              </div>
            </div>
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              <span>{saving ? 'Saving Changes...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
