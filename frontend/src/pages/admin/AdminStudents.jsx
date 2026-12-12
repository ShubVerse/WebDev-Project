import { useEffect, useState } from 'react';
import { Search, Users, Eye } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner } from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { formatDate, formatDateTime, getErrorMessage } from '../../utils/formatters';

export default function AdminStudents() {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const loadStudents = async () => {
      setLoading(true);
      try {
        const params = search.trim() ? { search: search.trim() } : {};
        const { data } = await api.get('/admin/students', { params });
        if (active) setStudents(data.students || []);
      } catch (err) {
        if (active) toast.error(getErrorMessage(err, 'Failed to load students.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(loadStudents, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, toast]);

  const inspectStudent = async (studentId) => {
    setDetailLoading(true);
    setSelectedDetail({ loading: true });
    try {
      const { data } = await api.get(`/admin/students/${studentId}`);
      setSelectedDetail(data);
    } catch (err) {
      setSelectedDetail(null);
      toast.error(getErrorMessage(err, 'Could not load student profile.'));
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="card card-padded" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h2 style={{ fontSize: '1.25rem' }}>Registered Students</h2>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.88rem' }}>
            Inspect student profiles and quiz participation
          </p>
        </div>

        <div style={{ position: 'relative', minWidth: 260 }}>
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
            type="text"
            className="form-input"
            style={{ paddingLeft: 36 }}
            placeholder="Search by name, email, or school..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading registered students..." />
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description="Registered student accounts will appear here."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Institution</th>
                <th>Attempts</th>
                <th>Avg Score</th>
                <th>Joined</th>
                <th style={{ textAlign: 'right' }}>Activity</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s._id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{s.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>{s.email}</div>
                  </td>
                  <td>{s.institution || '—'}</td>
                  <td>{s.attemptsCount}</td>
                  <td>
                    <strong>{s.averageScore}%</strong>
                  </td>
                  <td style={{ fontSize: '0.84rem', color: 'var(--color-ink-secondary)' }}>
                    {formatDate(s.createdAt)}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => inspectStudent(s._id)}
                    >
                      <Eye size={14} />
                      <span>Profile</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedDetail)}
        onClose={() => setSelectedDetail(null)}
        title={selectedDetail?.student?.name || 'Student Profile'}
      >
        {detailLoading ? (
          <Spinner label="Loading activity..." />
        ) : (
          selectedDetail?.student && (
            <div style={{ display: 'grid', gap: 16 }}>
              <div style={{ background: 'var(--color-surface-subtle)', padding: 14, borderRadius: 'var(--radius-md)', fontSize: '0.9rem', display: 'grid', gap: 6 }}>
                <div><strong>Email:</strong> {selectedDetail.student.email}</div>
                <div><strong>Institution:</strong> {selectedDetail.student.institution || 'Not specified'}</div>
                <div><strong>Bio:</strong> {selectedDetail.student.bio || 'No bio provided'}</div>
                <div><strong>Registered:</strong> {formatDateTime(selectedDetail.student.createdAt)}</div>
              </div>

              <div>
                <h4 style={{ marginBottom: 10, fontSize: '0.98rem' }}>
                  Quiz Attempts ({selectedDetail.attempts?.length || 0})
                </h4>
                {selectedDetail.attempts?.length === 0 ? (
                  <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.88rem' }}>
                    This student has not submitted any quizzes yet.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: 8 }}>
                    {selectedDetail.attempts.map((a) => (
                      <div
                        key={a._id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.88rem',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600 }}>{a.quizId?.title || 'Quiz'}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>
                            {formatDateTime(a.submittedAt)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong>{a.percentage}%</strong>
                          <span className={`badge ${a.passed ? 'badge-success' : 'badge-danger'}`}>
                            {a.passed ? 'Pass' : 'Fail'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </Modal>
    </div>
  );
}
