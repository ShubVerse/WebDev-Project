import { ShieldCheck, KeyRound, Database } from 'lucide-react';
import ProfilePage from '../student/ProfilePage';

export default function AdminSettings() {
  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div className="card card-padded" style={{ maxWidth: 680 }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: 12 }}>Security & Administration Notes</h2>
        <div style={{ display: 'grid', gap: 12, fontSize: '0.9rem', color: 'var(--color-ink-secondary)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <ShieldCheck size={18} color="var(--color-success)" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              All admin routes require a verified JWT signed with <code>JWT_SECRET</code> and role
              authorization enforced on Express middleware.
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <KeyRound size={18} color="var(--color-primary)" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Additional admin accounts are provisioned via the environment-driven{' '}
              <code>npm run init-admin</code> CLI script rather than public signup or hardcoded
              credentials.
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <Database size={18} color="var(--color-accent)" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Correct answers and question explanations remain omitted from student payloads until
              a quiz attempt is evaluated and finalized.
            </span>
          </div>
        </div>
      </div>

      <ProfilePage />
    </div>
  );
}
