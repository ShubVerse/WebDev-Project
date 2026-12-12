import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Search, Eye } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import { formatDateTime, formatDuration, getErrorMessage } from '../../utils/formatters';

export default function AdminResults() {
  const toast = useToast();
  const [results, setResults] = useState([]);
  const [summary, setSummary] = useState({ averagePercentage: 0, passRate: 0, passCount: 0, failCount: 0 });
  const [quizzes, setQuizzes] = useState([]);
  const [quizId, setQuizId] = useState('All');
  const [passed, setPassed] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/quizzes', { params: { includeDrafts: 'true' } })
      .then((res) => setQuizzes(res.data.quizzes || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const loadResults = async () => {
      setLoading(true);
      try {
        const params = {};
        if (quizId !== 'All') params.quizId = quizId;
        if (passed !== 'all') params.passed = passed;
        if (search.trim()) params.search = search.trim();

        const { data } = await api.get('/admin/results', { params });
        if (active) {
          setResults(data.results || []);
          setSummary(data.summary || {});
        }
      } catch (err) {
        if (active) toast.error(getErrorMessage(err, 'Failed to load results.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(loadResults, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [quizId, passed, search, toast]);

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Analytics Summary */}
      <div className="grid-4">
        <div className="card kpi-card">
          <span className="kpi-label">Filtered Attempts</span>
          <div className="kpi-value">{results.length}</div>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Average Score</span>
          <div className="kpi-value">{summary.averagePercentage || 0}%</div>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Pass Rate</span>
          <div className="kpi-value">{summary.passRate || 0}%</div>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Pass / Fail Count</span>
          <div className="kpi-value">
            {summary.passCount || 0} / {summary.failCount || 0}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div
        className="card card-padded"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 14,
          alignItems: 'end',
        }}
      >
        <div className="form-group">
          <label className="form-label" htmlFor="res-search">Search Student or Quiz</label>
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-ink-muted)',
              }}
            />
            <input
              id="res-search"
              type="text"
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Student name, email, or quiz..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="res-quiz">Filter by Quiz</label>
          <select
            id="res-quiz"
            className="form-select"
            value={quizId}
            onChange={(e) => setQuizId(e.target.value)}
          >
            <option value="All">All Quizzes</option>
            {quizzes.map((q) => (
              <option key={q._id} value={q._id}>
                {q.title}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="res-status">Outcome</label>
          <select
            id="res-status"
            className="form-select"
            value={passed}
            onChange={(e) => setPassed(e.target.value)}
          >
            <option value="all">All Outcomes</option>
            <option value="true">Passed Only</option>
            <option value="false">Failed Only</option>
          </select>
        </div>
      </div>

      {loading ? (
        <Spinner label="Analyzing results..." />
      ) : results.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No matching quiz results"
          description="Try broadening your filters or wait for students to submit quizzes."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Quiz</th>
                <th>Score</th>
                <th>Percentage</th>
                <th>Outcome</th>
                <th>Time</th>
                <th>Submitted</th>
                <th style={{ textAlign: 'right' }}>Review</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r._id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.studentId?.name || 'Student'}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
                      {r.studentId?.email}
                    </div>
                  </td>
                  <td>{r.quizId?.title || 'Deleted Quiz'}</td>
                  <td>
                    <strong>{r.score}</strong> / {r.totalMarks}
                  </td>
                  <td>
                    <strong>{r.percentage}%</strong>
                  </td>
                  <td>
                    <span className={`badge ${r.passed ? 'badge-success' : 'badge-danger'}`}>
                      {r.passed ? 'Passed' : 'Failed'}
                    </span>
                  </td>
                  <td>{formatDuration(r.timeTaken)}</td>
                  <td style={{ fontSize: '0.82rem', color: 'var(--color-ink-secondary)' }}>
                    {formatDateTime(r.submittedAt)}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <Link to={`/admin/results/${r._id}`} className="btn btn-secondary btn-sm">
                      <Eye size={14} />
                      <span>Inspect</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
