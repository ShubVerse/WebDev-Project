import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck, Clock, Award } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      style={{
        background: '#0f172a',
        color: '#cbd5e1',
        paddingBlock: '56px 32px',
        marginTop: 'auto',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 36,
            paddingBottom: 40,
            borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Link to="/" className="brand-logo" style={{ color: '#ffffff' }}>
              <span className="brand-mark">
                <GraduationCap size={20} />
              </span>
              <span>QuizCraft</span>
            </Link>
            <p style={{ fontSize: '0.9rem', color: '#94a3b8', lineHeight: 1.7 }}>
              A modern online assessment platform engineered for timed evaluations, instant
              server-verified grading, and actionable learning analytics.
            </p>
          </div>

          <div>
            <h4 style={{ color: '#ffffff', fontSize: '0.95rem', marginBottom: 14 }}>Platform</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
              <li><Link to="/" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Home</Link></li>
              <li><Link to="/about" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>About Platform</Link></li>
              <li><Link to="/contact" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Contact Support</Link></li>
              <li><Link to="/register" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Student Sign Up</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={{ color: '#ffffff', fontSize: '0.95rem', marginBottom: 14 }}>Access</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
              <li><Link to="/login" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Student Login</Link></li>
              <li><Link to="/login" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Instructor / Admin Login</Link></li>
              <li><Link to="/student/quizzes" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Browse Quizzes</Link></li>
              <li><Link to="/student/results" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Score Reports</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={{ color: '#ffffff', fontSize: '0.95rem', marginBottom: 14 }}>Trust & Reliability</h4>
            <div style={{ display: 'grid', gap: 10, fontSize: '0.86rem', color: '#94a3b8' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={16} color="#38bdf8" />
                <span>Server-side answer verification</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={16} color="#38bdf8" />
                <span>Synced countdown & auto-submit</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Award size={16} color="#38bdf8" />
                <span>Detailed question explanations</span>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            paddingTop: 24,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            fontSize: '0.85rem',
            color: '#64748b',
          }}
        >
          <span>© {year} QuizCraft Assessment Systems. All rights reserved.</span>
          <span>Built with React, Express, and MongoDB</span>
        </div>
      </div>
    </footer>
  );
}
