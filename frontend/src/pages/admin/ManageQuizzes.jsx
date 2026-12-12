import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Edit3, Trash2, Globe, EyeOff, BookOpen } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { difficultyBadgeClass, getErrorMessage } from '../../utils/formatters';

export default function ManageQuizzes() {
  const toast = useToast();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadQuizzes = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/quizzes', { params: { includeDrafts: 'true' } });
      setQuizzes(data.quizzes || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load quizzes.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuizzes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTogglePublish = async (quiz) => {
    setBusyId(quiz._id);
    try {
      const { data } = await api.put(`/quizzes/${quiz._id}`, {
        isPublished: !quiz.isPublished,
      });
      setQuizzes((prev) =>
        prev.map((q) => (q._id === quiz._id ? { ...q, isPublished: data.quiz.isPublished } : q))
      );
      toast.success(
        data.quiz.isPublished ? 'Quiz published to students.' : 'Quiz moved to drafts.'
      );
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not change publish status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    try {
      await api.delete(`/quizzes/${deleteTarget._id}`);
      setQuizzes((prev) => prev.filter((q) => q._id !== deleteTarget._id));
      toast.success('Quiz deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete quiz.'));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Spinner label="Loading quiz catalog..." />;

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: '1.3rem' }}>Manage Quizzes</h2>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.9rem' }}>
            {quizzes.length} total quiz(zes) in the repository
          </p>
        </div>
        <Link to="/admin/quizzes/new" className="btn btn-primary">
          <PlusCircle size={17} />
          <span>Create Quiz</span>
        </Link>
      </div>

      {quizzes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No quizzes created yet"
          description="Create your first quiz with MCQ questions and publish it for students."
          action={
            <Link to="/admin/quizzes/new" className="btn btn-primary">
              Create First Quiz
            </Link>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Quiz</th>
                <th>Category</th>
                <th>Difficulty</th>
                <th>Questions</th>
                <th>Duration</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {quizzes.map((q) => (
                <tr key={q._id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{q.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
                      Pass: {q.passingPercentage}% • {q.totalMarks} marks
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-neutral">{q.category}</span>
                  </td>
                  <td>
                    <span className={difficultyBadgeClass(q.difficulty)}>{q.difficulty}</span>
                  </td>
                  <td>{q.questionCount}</td>
                  <td>{q.duration} min</td>
                  <td>
                    <span className={`badge ${q.isPublished ? 'badge-success' : 'badge-warning'}`}>
                      {q.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busyId === q._id}
                        onClick={() => handleTogglePublish(q)}
                        title={q.isPublished ? 'Unpublish quiz' : 'Publish quiz'}
                      >
                        {q.isPublished ? <EyeOff size={14} /> : <Globe size={14} />}
                        <span>{q.isPublished ? 'Unpublish' : 'Publish'}</span>
                      </button>

                      <Link to={`/admin/quizzes/${q._id}/edit`} className="btn btn-secondary btn-sm">
                        <Edit3 size={14} />
                        <span>Edit</span>
                      </Link>

                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === q._id}
                        onClick={() => setDeleteTarget(q)}
                        aria-label={`Delete ${q.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Quiz?"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={busyId === deleteTarget?._id}
              onClick={handleDelete}
            >
              {busyId === deleteTarget?._id ? 'Deleting...' : 'Delete Permanently'}
            </button>
          </>
        }
      >
        <p style={{ color: 'var(--color-ink-secondary)' }}>
          Are you sure you want to delete <strong>{deleteTarget?.title}</strong>? All associated
          student attempt records for this quiz will also be removed.
        </p>
      </Modal>
    </div>
  );
}
