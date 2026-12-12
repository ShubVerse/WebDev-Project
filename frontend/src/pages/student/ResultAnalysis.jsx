import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  ArrowLeft,
  Award,
  BookOpen,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import { formatDateTime, formatDuration, getErrorMessage } from '../../utils/formatters';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function ResultAnalysis() {
  const { attemptId } = useParams();
  const toast = useToast();
  const [attempt, setAttempt] = useState(null);
  const [review, setReview] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    const loadAnalysis = async () => {
      try {
        const { data } = await api.get(`/attempts/${attemptId}`);
        if (active) {
          setAttempt(data.attempt);
          setReview(data.review || []);
        }
      } catch (err) {
        const msg = getErrorMessage(err, 'Could not load result details.');
        if (active) {
          setErrorMsg(msg);
          toast.error(msg);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAnalysis();
    return () => {
      active = false;
    };
  }, [attemptId, toast]);

  if (loading) return <Spinner label="Loading evaluation report..." />;

  if (errorMsg || !attempt) {
    return (
      <div className="card card-padded" style={{ textAlign: 'center', maxWidth: 520, margin: '24px auto' }}>
        <h3 style={{ marginBottom: 8 }}>Result Unavailable</h3>
        <p style={{ color: 'var(--color-ink-secondary)', marginBottom: 18 }}>{errorMsg}</p>
        <Link to="/student/results" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Back to Results</span>
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <Link to="/student/results" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} />
          <span>Back to My Results</span>
        </Link>
        <Link to="/student/quizzes" className="btn btn-primary btn-sm">
          <BookOpen size={15} />
          <span>Take Another Quiz</span>
        </Link>
      </div>

      {/* Summary Banner */}
      <div
        className="card card-padded"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 24,
          borderLeft: `5px solid ${attempt.passed ? 'var(--color-success)' : 'var(--color-danger)'}`,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-primary">{attempt.quiz.category}</span>
            <span className={`badge ${attempt.passed ? 'badge-success' : 'badge-danger'}`}>
              {attempt.passed ? 'PASSED' : 'FAILED'}
            </span>
            {attempt.status === 'timed_out' && (
              <span className="badge badge-warning">Auto-submitted on timeout</span>
            )}
          </div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: 4 }}>{attempt.quiz.title}</h2>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.88rem' }}>
            Submitted {formatDateTime(attempt.submittedAt)} • Passing threshold:{' '}
            {attempt.quiz.passingPercentage}%
          </p>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '2.4rem',
              fontWeight: 800,
              color: attempt.passed ? 'var(--color-success)' : 'var(--color-danger)',
              lineHeight: 1,
            }}
          >
            {attempt.percentage}%
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--color-ink-secondary)', marginTop: 6 }}>
            <strong>{attempt.score}</strong> / {attempt.totalMarks} marks obtained
          </div>
        </div>
      </div>

      {/* Breakdown Metrics */}
      <div className="grid-4">
        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Questions</span>
            <Award size={18} color="var(--color-primary)" />
          </div>
          <div className="kpi-value">{attempt.totalQuestions}</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Correct Answers</span>
            <CheckCircle2 size={18} color="var(--color-success)" />
          </div>
          <div className="kpi-value" style={{ color: 'var(--color-success)' }}>
            {attempt.correctAnswers}
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Incorrect / Unanswered</span>
            <XCircle size={18} color="var(--color-danger)" />
          </div>
          <div className="kpi-value" style={{ color: 'var(--color-danger)' }}>
            {attempt.incorrectAnswers} / {attempt.unansweredQuestions}
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Time Taken</span>
            <Clock size={18} color="var(--color-accent)" />
          </div>
          <div className="kpi-value">{formatDuration(attempt.timeTaken)}</div>
        </div>
      </div>

      {/* Question-by-Question Review */}
      <div style={{ display: 'grid', gap: 16 }}>
        <h3 style={{ fontSize: '1.2rem' }}>Detailed Answer Review</h3>
        {review.map((q, index) => (
          <div key={q._id} className="card card-padded" style={{ display: 'grid', gap: 14 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 700, color: 'var(--color-ink-muted)' }}>
                  Q{index + 1}.
                </span>
                {q.isUnanswered ? (
                  <span className="badge badge-neutral">
                    <MinusCircle size={13} />
                    Unanswered
                  </span>
                ) : q.isCorrect ? (
                  <span className="badge badge-success">
                    <CheckCircle2 size={13} />
                    Correct
                  </span>
                ) : (
                  <span className="badge badge-danger">
                    <XCircle size={13} />
                    Incorrect
                  </span>
                )}
              </div>

              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-ink-secondary)' }}>
                {q.earnedMarks} / {q.marks} marks
              </span>
            </div>

            <p style={{ fontWeight: 600, fontSize: '1.02rem' }}>{q.questionText}</p>

            <div style={{ display: 'grid', gap: 8 }}>
              {q.options.map((optText, optIdx) => {
                const isCorrectOption = optIdx === q.correctAnswer;
                const isUserSelection = optIdx === q.selectedOption;

                let bg = 'var(--color-surface)';
                let border = 'var(--color-border)';
                if (isCorrectOption) {
                  bg = 'var(--color-success-soft)';
                  border = 'var(--color-success-border)';
                } else if (isUserSelection && !isCorrectOption) {
                  bg = 'var(--color-danger-soft)';
                  border = 'var(--color-danger-border)';
                }

                return (
                  <div
                    key={optIdx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '11px 14px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${border}`,
                      background: bg,
                      fontSize: '0.92rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <strong style={{ minWidth: 20 }}>{LETTERS[optIdx]}.</strong>
                      <span>{optText}</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, flexShrink: 0 }}>
                      {isCorrectOption && (
                        <span style={{ color: 'var(--color-success)' }}>Correct Answer</span>
                      )}
                      {isUserSelection && !isCorrectOption && (
                        <span style={{ color: 'var(--color-danger)' }}>Your Choice</span>
                      )}
                      {isUserSelection && isCorrectOption && (
                        <span style={{ color: 'var(--color-success)', marginLeft: 8 }}>(Your Choice)</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {q.explanation && (
              <div
                style={{
                  background: 'var(--color-surface-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 14px',
                  fontSize: '0.88rem',
                  color: 'var(--color-ink-secondary)',
                }}
              >
                <strong style={{ color: 'var(--color-ink)' }}>Explanation: </strong>
                {q.explanation}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
