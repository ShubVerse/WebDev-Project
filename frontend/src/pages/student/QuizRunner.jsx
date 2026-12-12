import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Send,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import Modal from '../../components/Modal';
import { formatDuration, getErrorMessage } from '../../utils/formatters';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function QuizRunner() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({}); // { [questionId]: number }
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const storageKey = attempt ? `quizcraft_progress_${attempt._id}` : null;

  // Start or resume attempt on mount
  useEffect(() => {
    let active = true;
    const initAttempt = async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const { data } = await api.post('/attempts/start', { quizId });
        if (!active) return;

        setQuiz(data.quiz);
        setAttempt(data.attempt);
        setRemainingSeconds(data.attempt.remainingSeconds);

        // Merge server-saved answers with any local backup
        const initialMap = {};
        for (const entry of data.attempt.answers || []) {
          if (entry.selectedOption !== null && entry.selectedOption !== undefined) {
            initialMap[entry.questionId] = entry.selectedOption;
          }
        }
        try {
          const localRaw = localStorage.getItem(`quizcraft_progress_${data.attempt._id}`);
          if (localRaw) {
            const localMap = JSON.parse(localRaw);
            Object.assign(initialMap, localMap);
          }
        } catch {
          // Ignore malformed local backup
        }
        setAnswers(initialMap);

        if (data.resumed) {
          toast.info('Resumed your active quiz session.');
        }
      } catch (err) {
        if (active) {
          setErrorMsg(getErrorMessage(err, 'Unable to start quiz.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    initAttempt();
    return () => {
      active = false;
    };
  }, [quizId, toast]);

  const performSubmit = useCallback(
    async (isTimedOut = false) => {
      if (!attempt || submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setConfirmOpen(false);

      try {
        const formattedAnswers = Object.entries(answersRef.current).map(
          ([questionId, selectedOption]) => ({
            questionId,
            selectedOption,
          })
        );

        const { data } = await api.post('/attempts/submit', {
          attemptId: attempt._id,
          answers: formattedAnswers,
          timedOut: isTimedOut,
        });

        if (storageKey) {
          localStorage.removeItem(storageKey);
        }

        toast.success(
          isTimedOut
            ? 'Time expired — your quiz was automatically submitted.'
            : 'Quiz submitted! Viewing your evaluated results.'
        );
        navigate(`/student/results/${data.result._id}`, { replace: true });
      } catch (err) {
        submittedRef.current = false;
        setSubmitting(false);
        toast.error(getErrorMessage(err, 'Failed to submit quiz. Please try again.'));
      }
    },
    [attempt, navigate, storageKey, toast]
  );

  // Countdown synced against server expiresAt
  useEffect(() => {
    if (!attempt || submittedRef.current) return;

    const expiresAtMs = new Date(attempt.expiresAt).getTime();

    const tick = () => {
      const diff = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
      setRemainingSeconds(diff);
      if (diff <= 0 && !submittedRef.current) {
        performSubmit(true);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [attempt, performSubmit]);

  // Persist answers locally immediately and sync to backend periodically
  const syncProgressToServer = useCallback(
    async (nextAnswers) => {
      if (!attempt || submittedRef.current) return;
      try {
        const payload = Object.entries(nextAnswers).map(([questionId, selectedOption]) => ({
          questionId,
          selectedOption,
        }));
        const { data } = await api.put(`/attempts/${attempt._id}/progress`, {
          answers: payload,
        });
        if (data.autoSubmitted && !submittedRef.current) {
          submittedRef.current = true;
          navigate(`/student/results/${data.attemptId}`, { replace: true });
        }
      } catch {
        // Silent background save failure; local backup remains intact
      }
    },
    [attempt, navigate]
  );

  const handleSelectOption = (questionId, optionIdx) => {
    if (submittedRef.current || submitting) return;
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: optionIdx };
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
      }
      syncProgressToServer(next);
      return next;
    });
  };

  if (loading) return <Spinner label="Preparing your secure quiz environment..." />;

  if (errorMsg || !quiz) {
    return (
      <div className="card card-padded" style={{ maxWidth: 540, margin: '24px auto', textAlign: 'center' }}>
        <AlertTriangle size={36} color="var(--color-danger)" style={{ marginBottom: 12 }} />
        <h3 style={{ marginBottom: 8 }}>Cannot Start Quiz</h3>
        <p style={{ color: 'var(--color-ink-secondary)', marginBottom: 20 }}>
          {errorMsg || 'Quiz data is unavailable.'}
        </p>
        <Link to="/student/quizzes" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Back to Explore Quizzes</span>
        </Link>
      </div>
    );
  }

  const questions = quiz.questions || [];
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter(
    (q) => answers[q._id] !== undefined && answers[q._id] !== null
  ).length;
  const unansweredCount = questions.length - answeredCount;

  const timerClass =
    remainingSeconds <= 60 ? 'danger' : remainingSeconds <= 180 ? 'warning' : '';

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Quiz Top Bar */}
      <div
        className="card card-padded"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          paddingBlock: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span className="badge badge-primary">{quiz.category}</span>
            <span style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)' }}>
              {answeredCount} of {questions.length} answered
            </span>
          </div>
          <h2 style={{ fontSize: '1.2rem' }}>{quiz.title}</h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className={`timer-pill ${timerClass}`} aria-live="polite">
            <Clock size={17} />
            <span>{formatDuration(remainingSeconds)}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting}
            onClick={() => setConfirmOpen(true)}
          >
            <Send size={16} />
            <span>{submitting ? 'Submitting...' : 'Submit Quiz'}</span>
          </button>
        </div>
      </div>

      {/* Main Question & Palette Grid */}
      <div className="quiz-runner-grid">
        {/* Question Card */}
        <div className="card card-padded" style={{ display: 'grid', gap: 22 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: 14,
              borderBottom: '1px solid var(--color-border)',
            }}
          >
            <span style={{ fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.9rem' }}>
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span className="badge badge-neutral">
              {currentQuestion.marks} {currentQuestion.marks === 1 ? 'Mark' : 'Marks'}
            </span>
          </div>

          <h3 style={{ fontSize: '1.18rem', lineHeight: 1.45, fontWeight: 600 }}>
            {currentQuestion.questionText}
          </h3>

          <div style={{ display: 'grid', gap: 12 }}>
            {currentQuestion.options.map((optText, idx) => {
              const isSelected = answers[currentQuestion._id] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`option-btn ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleSelectOption(currentQuestion._id, idx)}
                >
                  <span className="option-letter">{OPTION_LETTERS[idx]}</span>
                  <span style={{ lineHeight: 1.5 }}>{optText}</span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 16,
              borderTop: '1px solid var(--color-border)',
              gap: 12,
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft size={17} />
              <span>Previous</span>
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              >
                <span>Next</span>
                <ChevronRight size={17} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-success"
                disabled={submitting}
                onClick={() => setConfirmOpen(true)}
              >
                <CheckCircle2 size={17} />
                <span>Review & Submit</span>
              </button>
            )}
          </div>
        </div>

        {/* Question Navigator Sidebar */}
        <div className="card card-padded" style={{ display: 'grid', gap: 16 }}>
          <h4 style={{ fontSize: '0.98rem' }}>Question Navigator</h4>
          <div className="q-palette">
            {questions.map((q, idx) => {
              const isAnswered = answers[q._id] !== undefined && answers[q._id] !== null;
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q._id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`q-pill ${isCurrent ? 'current' : isAnswered ? 'answered' : ''}`}
                  aria-label={`Go to question ${idx + 1}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'grid',
              gap: 8,
              paddingTop: 14,
              borderTop: '1px solid var(--color-border)',
              fontSize: '0.82rem',
              color: 'var(--color-ink-secondary)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  background: 'var(--color-primary)',
                  display: 'inline-block',
                }}
              />
              <span>Current Question</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  background: 'var(--color-success-soft)',
                  border: '1px solid var(--color-success-border)',
                  display: 'inline-block',
                }}
              />
              <span>Answered ({answeredCount})</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  display: 'inline-block',
                }}
              />
              <span>Unanswered ({unansweredCount})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      <Modal
        isOpen={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        title="Submit Quiz Assessment?"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={() => setConfirmOpen(false)}
            >
              Continue Quiz
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => performSubmit(false)}
            >
              {submitting ? 'Evaluating...' : 'Confirm & Submit'}
            </button>
          </>
        }
      >
        <div style={{ display: 'grid', gap: 12, fontSize: '0.94rem' }}>
          <p style={{ color: 'var(--color-ink-secondary)' }}>
            Once submitted, you cannot modify your answers. Your responses will be evaluated
            immediately.
          </p>
          <div
            style={{
              background: 'var(--color-surface-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: 14,
              display: 'grid',
              gap: 6,
            }}
          >
            <div>
              <strong>Answered:</strong> {answeredCount} of {questions.length}
            </div>
            <div>
              <strong>Unanswered:</strong> {unansweredCount}
            </div>
            <div>
              <strong>Time Remaining:</strong> {formatDuration(remainingSeconds)}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
