import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Award,
  TrendingUp,
  ArrowRight,
  Compass,
  Clock,
  User,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import { formatDate, formatDuration, getErrorMessage } from '../../utils/formatters';

export default function StudentDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      try {
        const res = await api.get('/attempts/dashboard');
        if (active) setData(res.data);
      } catch (err) {
        if (active) toast.error(getErrorMessage(err, 'Failed to load dashboard metrics.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [toast]);

  if (loading) return <Spinner label="Loading your learning overview..." />;

  const stats = data?.stats || {
    totalAttempts: 0,
    completedUniqueQuizzes: 0,
    availableQuizzes: 0,
    averageScore: 0,
    passRate: 0,
    bestScore: 0,
  };
  const recentAttempts = data?.recentAttempts || [];
  const categoryBreakdown = data?.categoryBreakdown || [];

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {/* Welcome Banner */}
      <div
        className="card card-padded"
        style={{
          background: 'linear-gradient(135deg, #4f46e5 0%, #0284c7 100%)',
          color: '#ffffff',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
          border: 'none',
        }}
      >
        <div>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, marginBottom: 4 }}>
            Welcome back, {user?.institution || 'Student'}
          </p>
          <h2 style={{ color: '#ffffff', fontSize: 'clamp(1.4rem, 2.5vw, 1.85rem)' }}>
            Hello, {user?.name}
          </h2>
          <p style={{ opacity: 0.92, marginTop: 6, maxWidth: 520, fontSize: '0.94rem' }}>
            Track your assessment scores, resume active quizzes, or challenge yourself with a new
            subject today.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link
            to="/student/quizzes"
            className="btn"
            style={{ background: '#ffffff', color: 'var(--color-primary)' }}
          >
            <Compass size={17} />
            <span>Explore Quizzes</span>
          </Link>
          <Link
            to="/student/results"
            className="btn"
            style={{
              background: 'rgba(255,255,255,0.16)',
              color: '#ffffff',
              borderColor: 'rgba(255,255,255,0.28)',
            }}
          >
            <Award size={17} />
            <span>View Results</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4">
        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Quizzes Attempted</span>
            <span
              className="kpi-icon"
              style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}
            >
              <BookOpen size={18} />
            </span>
          </div>
          <div className="kpi-value">{stats.totalAttempts}</div>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
            {stats.completedUniqueQuizzes} unique quiz(zes) completed
          </span>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Available Quizzes</span>
            <span
              className="kpi-icon"
              style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}
            >
              <Compass size={18} />
            </span>
          </div>
          <div className="kpi-value">{stats.availableQuizzes}</div>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
            Published & ready to attempt
          </span>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Average Score</span>
            <span
              className="kpi-icon"
              style={{ background: 'var(--color-success-soft)', color: 'var(--color-success)' }}
            >
              <TrendingUp size={18} />
            </span>
          </div>
          <div className="kpi-value">{stats.averageScore}%</div>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
            Best score: {stats.bestScore}%
          </span>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Pass Rate</span>
            <span
              className="kpi-icon"
              style={{ background: 'var(--color-warning-soft)', color: 'var(--color-warning)' }}
            >
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="kpi-value">{stats.passRate}%</div>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
            Across completed attempts
          </span>
        </div>
      </div>

      {/* Main Content Split: Recent Attempts + Performance & Profile */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 24,
          alignItems: 'start',
        }}
      >
        <div className="card card-padded" style={{ gridColumn: 'span 1' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 18,
            }}
          >
            <h3 style={{ fontSize: '1.1rem' }}>Recent Quiz Attempts</h3>
            <Link
              to="/student/results"
              style={{
                fontSize: '0.85rem',
                color: 'var(--color-primary)',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <span>All results</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {recentAttempts.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No attempts yet"
              description="Take your first quiz to see your score trends and detailed feedback here."
              action={
                <Link to="/student/quizzes" className="btn btn-primary btn-sm">
                  Browse Quizzes
                </Link>
              }
            />
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {recentAttempts.map((attempt) => (
                <Link
                  key={attempt._id}
                  to={`/student/results/${attempt._id}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '13px 14px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-surface)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: '0.94rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {attempt.quizId?.title || 'Deleted Quiz'}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        fontSize: '0.8rem',
                        color: 'var(--color-ink-muted)',
                        marginTop: 2,
                      }}
                    >
                      <span>{formatDate(attempt.submittedAt)}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} />
                        {formatDuration(attempt.timeTaken)}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                      {attempt.percentage}%
                    </span>
                    <span className={`badge ${attempt.passed ? 'badge-success' : 'badge-danger'}`}>
                      {attempt.passed ? 'Passed' : 'Failed'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gap: 20 }}>
          {/* Performance Overview */}
          <div className="card card-padded">
            <h3 style={{ fontSize: '1.1rem', marginBottom: 16 }}>Performance by Category</h3>
            {categoryBreakdown.length === 0 ? (
              <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.9rem' }}>
                Complete quizzes across categories to unlock subject performance bars.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: 14 }}>
                {categoryBreakdown.map((item) => (
                  <div key={item.category}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.88rem',
                        fontWeight: 600,
                        marginBottom: 6,
                      }}
                    >
                      <span>{item.category}</span>
                      <span>
                        {item.averagePercentage}% ({item.attempts})
                      </span>
                    </div>
                    <div
                      style={{
                        height: 8,
                        borderRadius: 99,
                        background: 'var(--color-surface-subtle)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(100, item.averagePercentage)}%`,
                          height: '100%',
                          background: 'var(--color-primary)',
                          borderRadius: 99,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Student Profile Summary */}
          <div className="card card-padded">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <h3 style={{ fontSize: '1.1rem' }}>Student Profile</h3>
              <Link to="/student/profile" className="btn btn-secondary btn-sm">
                <User size={14} />
                <span>Edit Profile</span>
              </Link>
            </div>
            <div style={{ display: 'grid', gap: 8, fontSize: '0.9rem' }}>
              <div>
                <span style={{ color: 'var(--color-ink-muted)' }}>Name: </span>
                <strong>{user?.name}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--color-ink-muted)' }}>Email: </span>
                <span>{user?.email}</span>
              </div>
              <div>
                <span style={{ color: 'var(--color-ink-muted)' }}>Institution: </span>
                <span>{user?.institution || 'Not specified'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
