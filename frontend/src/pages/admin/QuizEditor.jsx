import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Plus, Trash2, Save, ArrowLeft, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import { getErrorMessage } from '../../utils/formatters';

const createEmptyQuestion = () => ({
  questionText: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  marks: 1,
  explanation: '',
});

export default function QuizEditor() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [duration, setDuration] = useState(15);
  const [difficulty, setDifficulty] = useState('Medium');
  const [passingPercentage, setPassingPercentage] = useState(60);
  const [isPublished, setIsPublished] = useState(false);
  const [questions, setQuestions] = useState([createEmptyQuestion()]);

  useEffect(() => {
    if (!isEditing) return;
    let active = true;
    const loadQuiz = async () => {
      try {
        const { data } = await api.get(`/quizzes/${id}`);
        if (!active) return;
        const q = data.quiz;
        setTitle(q.title || '');
        setDescription(q.description || '');
        setCategory(q.category || '');
        setDuration(q.duration || 15);
        setDifficulty(q.difficulty || 'Medium');
        setPassingPercentage(q.passingPercentage || 60);
        setIsPublished(Boolean(q.isPublished));
        setQuestions(
          q.questions && q.questions.length > 0
            ? q.questions.map((item) => ({
                _id: item._id,
                questionText: item.questionText,
                options: [...item.options],
                correctAnswer: item.correctAnswer,
                marks: item.marks || 1,
                explanation: item.explanation || '',
              }))
            : [createEmptyQuestion()]
        );
      } catch (err) {
        if (active) toast.error(getErrorMessage(err, 'Failed to load quiz details.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadQuiz();
    return () => {
      active = false;
    };
  }, [id, isEditing, toast]);

  const updateQuestionField = (qIdx, field, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qIdx ? { ...q, [field]: value } : q))
    );
  };

  const updateOption = (qIdx, optIdx, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx) return q;
        const nextOptions = [...q.options];
        nextOptions[optIdx] = value;
        return { ...q, options: nextOptions };
      })
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (title.trim().length < 3) return toast.error('Quiz title must be at least 3 characters.');
    if (description.trim().length < 10) return toast.error('Description must be at least 10 characters.');
    if (!category.trim()) return toast.error('Category is required.');

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (q.questionText.trim().length < 5) {
        return toast.error(`Question ${i + 1}: Text must be at least 5 characters.`);
      }
      if (q.options.some((o) => !o.trim())) {
        return toast.error(`Question ${i + 1}: All 4 options must be filled in.`);
      }
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        duration: Number(duration),
        difficulty,
        passingPercentage: Number(passingPercentage),
        isPublished: Boolean(isPublished),
        questions: questions.map((q) => ({
          ...(q._id ? { _id: q._id } : {}),
          questionText: q.questionText.trim(),
          options: q.options.map((o) => o.trim()),
          correctAnswer: Number(q.correctAnswer),
          marks: Number(q.marks) || 1,
          explanation: q.explanation.trim(),
        })),
      };

      if (isEditing) {
        await api.put(`/quizzes/${id}`, payload);
        toast.success('Quiz updated successfully.');
      } else {
        await api.post('/quizzes', payload);
        toast.success('Quiz created successfully.');
      }
      navigate('/admin/quizzes');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save quiz.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading quiz editor..." />;

  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 1), 0);

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 24, maxWidth: 960 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <Link to="/admin/quizzes" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} />
          <span>Back to Quizzes</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="badge badge-neutral">
            {questions.length} Questions • {totalMarks} Total Marks
          </span>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            <span>{saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Quiz'}</span>
          </button>
        </div>
      </div>

      {/* Quiz Metadata */}
      <div className="card card-padded" style={{ display: 'grid', gap: 18 }}>
        <h2 style={{ fontSize: '1.2rem' }}>{isEditing ? 'Edit Quiz Settings' : 'Create New Quiz'}</h2>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="qe-title">Quiz Title</label>
            <input
              id="qe-title"
              type="text"
              className="form-input"
              placeholder="e.g. JavaScript Async & Promises"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="qe-category">Category</label>
            <input
              id="qe-category"
              type="text"
              className="form-input"
              placeholder="e.g. JavaScript, Databases, React"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="qe-desc">Description</label>
          <textarea
            id="qe-desc"
            rows={3}
            className="form-textarea"
            placeholder="Describe what topics and skills this assessment evaluates..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label" htmlFor="qe-duration">Duration (Minutes)</label>
            <input
              id="qe-duration"
              type="number"
              min={1}
              max={180}
              className="form-input"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="qe-difficulty">Difficulty Level</label>
            <select
              id="qe-difficulty"
              className="form-select"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="qe-pass">Passing Percentage (%)</label>
            <input
              id="qe-pass"
              type="number"
              min={1}
              max={100}
              className="form-input"
              value={passingPercentage}
              onChange={(e) => setPassingPercentage(e.target.value)}
              required
            />
          </div>
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 600 }}>
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            style={{ width: 18, height: 18 }}
          />
          <span>Publish quiz immediately so students can attempt it</span>
        </label>
      </div>

      {/* Questions Builder */}
      <div style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1.15rem' }}>Questions ({questions.length})</h3>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setQuestions((prev) => [...prev, createEmptyQuestion()])}
          >
            <Plus size={15} />
            <span>Add Question</span>
          </button>
        </div>

        {questions.map((q, qIdx) => (
          <div key={q._id || qIdx} className="card card-padded" style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-primary">Question {qIdx + 1}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ fontSize: '0.84rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  Marks:
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className="form-input"
                    style={{ width: 72, padding: '6px 10px' }}
                    value={q.marks}
                    onChange={(e) => updateQuestionField(qIdx, 'marks', e.target.value)}
                  />
                </label>
                {questions.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setQuestions((prev) => prev.filter((_, idx) => idx !== qIdx))}
                    aria-label={`Remove question ${qIdx + 1}`}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Question Prompt</label>
              <textarea
                rows={2}
                className="form-textarea"
                placeholder="Enter the multiple-choice question..."
                value={q.questionText}
                onChange={(e) => updateQuestionField(qIdx, 'questionText', e.target.value)}
                required
              />
            </div>

            <div className="grid-2">
              {q.options.map((opt, optIdx) => {
                const isCorrect = Number(q.correctAnswer) === optIdx;
                return (
                  <div key={optIdx} className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="form-label" style={{ fontSize: '0.82rem' }}>
                        Option {String.fromCharCode(65 + optIdx)}
                      </label>
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          color: isCorrect ? 'var(--color-success)' : 'var(--color-ink-muted)',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="radio"
                          name={`correct-${qIdx}`}
                          checked={isCorrect}
                          onChange={() => updateQuestionField(qIdx, 'correctAnswer', optIdx)}
                        />
                        {isCorrect && <CheckCircle2 size={13} />}
                        <span>Correct</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      className="form-input"
                      placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                      value={opt}
                      onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                      required
                    />
                  </div>
                );
              })}
            </div>

            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.84rem' }}>
                Explanation (Shown to students after submission)
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="Optional explanation for the correct answer..."
                value={q.explanation}
                onChange={(e) => updateQuestionField(qIdx, 'explanation', e.target.value)}
              />
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}
