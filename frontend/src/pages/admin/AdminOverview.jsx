import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, BookOpen, CheckCircle2, BarChart3, PlusCircle, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export default function AdminOverview() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadOverview = async () => {
      try {
        const res = await api.get('/admin/dashboard');
        if (active) setData(res.data);
      } catch (err) {
        if (active) toast.error(getErrorMessage(err, 'Failed to load admin overview.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOverview();
    return () => {
      active = false;
    };
  }, [toast]);

  if (loading) return <Spinner label="Loading platform telemetry..." />;

  const stats = data?.stats || {};
  const recentAttempts = data?.recentAttempts || [];
  const quizzesByCategory = data?.quizzesByCategory || [];

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div
        className="card card-padded"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.35rem', marginBottom: 4 }}>Administrator Overview</h2>
          <p style={{ color: 'var(--color-ink-secondary)', fontSize: '0.92rem' }}>
            Manage quiz catalogs, monitor student participation, and inspect grading metrics.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link to="/admin/quizzes/new" className="btn btn-primary">
            <PlusCircle size={17} />
            <span>Create Quiz</span>
          </Link>
          <Link to="/admin/questions" className="btn btn-secondary">
            <span>Manage Questions</span>
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid-4">
        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Registered Students</span>
            <span className="kpi-icon" style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
              <Users size={18} />
            </span>
          </div>
          <div className="kpi-value">{stats.totalStudents || 0}</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Quizzes (Published / Draft)</span>
            <span className="kpi-icon" style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
              <BookOpen size={18} />
            </span>
          </div>
          <div className="kpi-value">{stats.totalQuizzes || 0}</div>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
            {stats.publishedQuizzes || 0} published • {stats.draftQuizzes || 0} drafts
          </span>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Submissions</span>
            <span className="kpi-icon" style={{ background: 'var(--color-success-soft)', color: 'var(--color-success)' }}>
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="kpi-value">{stats.totalAttempts || 0}</div>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
            Pass rate: {stats.passRate || 0}%
          </span>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Platform Avg Score</span>
            <span className="kpi-icon" style={{ background: 'var(--color-warning-soft)', color: 'var(--color-warning)' }}>
              <BarChart3 size={18} />
            </span>
          </div>
          <div className="kpi-value">{stats.averageScore || 0}%</div>
        </div>
      </div>

      {/* Recent Attempts & Categories */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 24,
          alignItems: 'start',
        }}
      >
        <div className="card card-padded">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: '1.1rem' }}>Recent Student Submissions</h3>
            <Link
              to="/admin/results"
              style={{ fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <span>View all</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {recentAttempts.length === 0 ? (
            <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.9rem' }}>
              No student submissions recorded yet.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {recentAttempts.map((a) => (
                <Link
                  key={a._id}
                  to={`/admin/results/${a._id}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '11px 14px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                      {a.studentId?.name || 'Student'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
                      {a.quizId?.title || 'Quiz'} • {formatDateTime(a.submittedAt)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <strong>{a.percentage}%</strong>
                    <span className={`badge ${a.passed ? 'badge-success' : 'badge-danger'}`}>
                      {a.passed ? 'Pass' : 'Fail'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card card-padded">
          <h3 style={{ fontSize: '1.1rem', marginBottom: 16 }}>Quizzes by Category</h3>
          {quizzesByCategory.length === 0 ? (
            <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.9rem' }}>
              Create your first quiz to see category distributions.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {quizzesByCategory.map((cat) => (
                <div
                  key={cat.category}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--color-surface-subtle)',
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{cat.category}</span>
                  <span className="badge badge-neutral">
                    {cat.published} / {cat.count} published
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
