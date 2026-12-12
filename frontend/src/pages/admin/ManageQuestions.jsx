import { useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, CheckCircle2, ListChecks } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { getErrorMessage } from '../../utils/formatters';

const blankQuestion = {
  questionText: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  marks: 1,
  explanation: '',
};

export default function ManageQuestions() {
  const toast = useToast();
  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [form, setForm] = useState(blankQuestion);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadList = async () => {
      try {
        const { data } = await api.get('/quizzes', { params: { includeDrafts: 'true' } });
        const list = data.quizzes || [];
        setQuizzes(list);
        if (list.length > 0) setSelectedQuizId(list[0]._id);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load quizzes.'));
      } finally {
        setLoading(false);
      }
    };
    loadList();
  }, [toast]);

  useEffect(() => {
    if (!selectedQuizId) {
      setActiveQuiz(null);
      return;
    }
    let active = true;
    const loadSelected = async () => {
      try {
        const { data } = await api.get(`/quizzes/${selectedQuizId}`);
        if (active) setActiveQuiz(data.quiz);
      } catch (err) {
        if (active) toast.error(getErrorMessage(err, 'Failed to load quiz questions.'));
      }
    };
    loadSelected();
    return () => {
      active = false;
    };
  }, [selectedQuizId, toast]);

  const openAddModal = () => {
    setEditingQuestionId(null);
    setForm({ ...blankQuestion, options: ['', '', '', ''] });
    setModalOpen(true);
  };

  const openEditModal = (q) => {
    setEditingQuestionId(q._id);
    setForm({
      questionText: q.questionText,
      options: [...q.options],
      correctAnswer: q.correctAnswer,
      marks: q.marks || 1,
      explanation: q.explanation || '',
    });
    setModalOpen(true);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (form.questionText.trim().length < 5) {
      return toast.error('Question text must be at least 5 characters.');
    }
    if (form.options.some((o) => !o.trim())) {
      return toast.error('All 4 options are required.');
    }

    setSaving(true);
    try {
      const payload = {
        questionText: form.questionText.trim(),
        options: form.options.map((o) => o.trim()),
        correctAnswer: Number(form.correctAnswer),
        marks: Number(form.marks) || 1,
        explanation: form.explanation.trim(),
      };

      const res = editingQuestionId
        ? await api.put(`/quizzes/${selectedQuizId}/questions/${editingQuestionId}`, payload)
        : await api.post(`/quizzes/${selectedQuizId}/questions`, payload);

      setActiveQuiz(res.data.quiz);
      setModalOpen(false);
      toast.success(editingQuestionId ? 'Question updated.' : 'Question added.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save question.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = async (questionId) => {
    try {
      const res = await api.delete(`/quizzes/${selectedQuizId}/questions/${questionId}`);
      setActiveQuiz(res.data.quiz);
      toast.success('Question deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete question.'));
    }
  };

  if (loading) return <Spinner label="Loading question manager..." />;

  if (quizzes.length === 0) {
    return (
      <EmptyState
        icon={ListChecks}
        title="No quizzes available"
        description="Create a quiz first before adding questions to its question bank."
      />
    );
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div
        className="card card-padded"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'end',
          gap: 16,
        }}
      >
        <div className="form-group" style={{ flex: '1 1 280px' }}>
          <label className="form-label" htmlFor="qm-quiz-select">
            Select Quiz Question Bank
          </label>
          <select
            id="qm-quiz-select"
            className="form-select"
            value={selectedQuizId}
            onChange={(e) => setSelectedQuizId(e.target.value)}
          >
            {quizzes.map((q) => (
              <option key={q._id} value={q._id}>
                {q.title} ({q.category})
              </option>
            ))}
          </select>
        </div>

        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} />
          <span>Add MCQ Question</span>
        </button>
      </div>

      {!activeQuiz ? (
        <Spinner label="Loading questions..." />
      ) : activeQuiz.questions.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No questions in this quiz"
          description="Add your first multiple-choice question with four options and a correct answer."
          action={
            <button type="button" className="btn btn-primary" onClick={openAddModal}>
              Add First Question
            </button>
          }
        />
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {activeQuiz.questions.map((q, idx) => (
            <div key={q._id} className="card card-padded" style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-primary">Q{idx + 1}</span>
                  <span className="badge badge-neutral">{q.marks} Marks</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openEditModal(q)}
                  >
                    <Edit3 size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteQuestion(q._id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <p style={{ fontWeight: 600 }}>{q.questionText}</p>

              <div className="grid-2" style={{ gap: 8 }}>
                {q.options.map((opt, optIdx) => {
                  const isCorrect = optIdx === q.correctAnswer;
                  return (
                    <div
                      key={optIdx}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 'var(--radius-sm)',
                        border: `1px solid ${isCorrect ? 'var(--color-success-border)' : 'var(--color-border)'}`,
                        background: isCorrect ? 'var(--color-success-soft)' : 'var(--color-surface)',
                        fontSize: '0.88rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <span>
                        <strong>{String.fromCharCode(65 + optIdx)}.</strong> {opt}
                      </span>
                      {isCorrect && <CheckCircle2 size={15} color="var(--color-success)" />}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingQuestionId ? 'Edit Question' : 'Add New Question'}
      >
        <form onSubmit={handleSaveQuestion} style={{ display: 'grid', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Question Text</label>
            <textarea
              rows={2}
              className="form-textarea"
              value={form.questionText}
              onChange={(e) => setForm({ ...form, questionText: e.target.value })}
              required
            />
          </div>

          {form.options.map((opt, idx) => (
            <div key={idx} className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <label className="form-label" style={{ fontSize: '0.82rem' }}>
                  Option {String.fromCharCode(65 + idx)}
                </label>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <input
                    type="radio"
                    name="modal-correct"
                    checked={Number(form.correctAnswer) === idx}
                    onChange={() => setForm({ ...form, correctAnswer: idx })}
                  />
                  Correct Answer
                </label>
              </div>
              <input
                type="text"
                className="form-input"
                value={opt}
                onChange={(e) => {
                  const next = [...form.options];
                  next[idx] = e.target.value;
                  setForm({ ...form, options: next });
                }}
                required
              />
            </div>
          ))}

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Marks</label>
              <input
                type="number"
                min={1}
                max={100}
                className="form-input"
                value={form.marks}
                onChange={(e) => setForm({ ...form, marks: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Explanation</label>
              <input
                type="text"
                className="form-input"
                value={form.explanation}
                onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Question'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
