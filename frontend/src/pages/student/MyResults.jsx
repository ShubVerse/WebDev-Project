import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Eye, Clock, Compass } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import { formatDateTime, formatDuration, getErrorMessage } from '../../utils/formatters';

export default function MyResults() {
  const toast = useToast();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadResults = async () => {
      try {
        const { data } = await api.get('/attempts/my-results');
        if (active) setResults(data.results || []);
      } catch (err) {
        if (active) toast.error(getErrorMessage(err, 'Unable to load quiz results.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadResults();
    return () => {
      active = false;
    };
  }, [toast]);

  if (loading) return <Spinner label="Loading your result history..." />;

  if (results.length === 0) {
    return (
      <EmptyState
        icon={Award}
        title="No quiz results yet"
        description="Complete your first quiz to view detailed scorecards and answer explanations."
        action={
          <Link to="/student/quizzes" className="btn btn-primary">
            <Compass size={16} />
            <span>Explore Quizzes</span>
          </Link>
        }
      />
    );
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Quiz Title</th>
              <th>Category</th>
              <th>Score</th>
              <th>Percentage</th>
              <th>Status</th>
              <th>Time Taken</th>
              <th>Submitted</th>
              <th style={{ textAlign: 'right' }}>Review</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r._id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{r.quizId?.title || 'Quiz Removed'}</div>
                </td>
                <td>
                  <span className="badge badge-neutral">{r.quizId?.category || 'General'}</span>
                </td>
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
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Clock size={14} color="var(--color-ink-muted)" />
                    {formatDuration(r.timeTaken)}
                  </span>
                </td>
                <td style={{ color: 'var(--color-ink-secondary)', fontSize: '0.84rem' }}>
                  {formatDateTime(r.submittedAt)}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <Link to={`/student/results/${r._id}`} className="btn btn-secondary btn-sm">
                    <Eye size={14} />
                    <span>Details</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
