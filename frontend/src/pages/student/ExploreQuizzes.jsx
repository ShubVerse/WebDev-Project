import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Clock, HelpCircle, Play, Award, BookOpen } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import { difficultyBadgeClass, getErrorMessage } from '../../utils/formatters';

export default function ExploreQuizzes() {
  const navigate = useNavigate();
  const toast = useToast();

  const [quizzes, setQuizzes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchQuizzes = async () => {
      setLoading(true);
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (category !== 'All') params.category = category;
        if (difficulty !== 'All') params.difficulty = difficulty;

        const { data } = await api.get('/quizzes', { params });
        if (active) {
          setQuizzes(data.quizzes || []);
          if (data.categories) setCategories(data.categories);
        }
      } catch (err) {
        if (active) toast.error(getErrorMessage(err, 'Could not load quizzes.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(fetchQuizzes, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, category, difficulty, toast]);

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Filters Bar */}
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
          <label className="form-label" htmlFor="quiz-search">
            Search Quizzes
          </label>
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
              id="quiz-search"
              type="text"
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search by title or topic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="quiz-category">
            Category
          </label>
          <select
            id="quiz-category"
            className="form-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="quiz-difficulty">
            Difficulty
          </label>
          <select
            id="quiz-difficulty"
            className="form-select"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="All">All Levels</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading available quizzes..." />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching quizzes found"
          description="Try clearing your search or choosing a different category or difficulty filter."
          action={
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setDifficulty('All');
              }}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid-3">
          {quizzes.map((quiz) => (
            <div
              key={quiz._id}
              className="card card-hover card-padded"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <span className="badge badge-primary">{quiz.category}</span>
                  <span className={difficultyBadgeClass(quiz.difficulty)}>{quiz.difficulty}</span>
                </div>

                <h3 style={{ fontSize: '1.12rem', marginBottom: 8 }}>{quiz.title}</h3>
                <p
                  style={{
                    fontSize: '0.9rem',
                    color: 'var(--color-ink-secondary)',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {quiz.description}
                </p>
              </div>

              <div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 8,
                    paddingBlock: 12,
                    borderTop: '1px solid var(--color-border)',
                    borderBottom: '1px solid var(--color-border)',
                    marginBottom: 16,
                    fontSize: '0.82rem',
                    color: 'var(--color-ink-secondary)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <HelpCircle size={14} color="var(--color-primary)" />
                    <span>{quiz.questionCount} Qs</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Clock size={14} color="var(--color-primary)" />
                    <span>{quiz.duration} min</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Award size={14} color="var(--color-primary)" />
                    <span>Pass {quiz.passingPercentage}%</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={quiz.questionCount === 0}
                  onClick={() => navigate(`/student/quiz/${quiz._id}`)}
                >
                  <Play size={16} />
                  <span>{quiz.questionCount === 0 ? 'No Questions Yet' : 'Start Quiz'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
