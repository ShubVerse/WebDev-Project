import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  BarChart3,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Code2,
  Database,
  Cpu,
  Layers,
  Award,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const features = [
  {
    icon: Clock,
    title: 'Precision Countdown Engine',
    description:
      'Server-synchronized timers track elapsed duration accurately, recover gracefully on refresh, and auto-submit when time reaches zero.',
  },
  {
    icon: ShieldCheck,
    title: 'Tamper-Proof Evaluation',
    description:
      'Correct answers and explanations remain strictly on the server until submission. Every score is calculated and verified server-side.',
  },
  {
    icon: BarChart3,
    title: 'Instant Result Analytics',
    description:
      'Students receive immediate pass/fail feedback, mark breakdowns, time metrics, and detailed explanations for every question.',
  },
  {
    icon: Layers,
    title: 'Role-Based Control Center',
    description:
      'Separate portals for Students and Administrators with dedicated workflows for attempting quizzes, authoring questions, and auditing results.',
  },
  {
    icon: Users,
    title: 'Cohort & Student Tracking',
    description:
      'Instructors can review registered learners, filter quiz attempts by status or assessment, and monitor pass rates effortlessly.',
  },
  {
    icon: Award,
    title: 'Responsive Across Devices',
    description:
      'Designed for distraction-free focus on desktops, tablets, and mobile screens with touch-friendly question navigation.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Create Your Account',
    description:
      'Register in seconds as a student to access published quizzes and track your personal learning progress.',
  },
  {
    number: '02',
    title: 'Choose an Assessment',
    description:
      'Filter quizzes by category or difficulty level, review duration and passing thresholds, and launch when ready.',
  },
  {
    number: '03',
    title: 'Attempt with Focus',
    description:
      'Navigate cleanly between questions, monitor answered vs. unanswered pills, and rely on continuous progress saving.',
  },
  {
    number: '04',
    title: 'Review & Improve',
    description:
      'Submit to receive an instant server-verified score report with explanations for every right and wrong answer.',
  },
];

const categories = [
  { name: 'JavaScript & ES6+', count: 'Core Language & Async', icon: Code2, tone: '#4f46e5' },
  { name: 'React & Frontend', count: 'Hooks, State & UI', icon: Sparkles, tone: '#0ea5e9' },
  { name: 'Backend & APIs', count: 'Node, Express & Security', icon: Cpu, tone: '#059669' },
  { name: 'Databases & CS', count: 'MongoDB & Algorithms', icon: Database, tone: '#d97706' },
];

const benefits = [
  'Zero manual grading overhead — scores calculate instantaneously upon submission.',
  'Prevents duplicate submissions and unauthorized answer inspection.',
  'Built-in question bank management with publish/draft workflows for instructors.',
  'Persistent attempt history lets students measure improvement across subjects.',
];

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const primaryCta = isAuthenticated ? (isAdmin ? '/admin' : '/student') : '/register';

  return (
    <div>
      {/* Hero Section */}
      <section
        style={{
          paddingBlock: '76px 84px',
          background:
            'radial-gradient(circle at 85% 15%, rgba(14, 165, 233, 0.12), transparent 40%), radial-gradient(circle at 15% 20%, rgba(79, 70, 229, 0.1), transparent 45%)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 48,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div>
              <span className="badge badge-primary">
                <Sparkles size={13} />
                <span>Next-Gen Online Assessment Platform</span>
              </span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(2.2rem, 4.4vw, 3.35rem)',
                fontWeight: 800,
                lineHeight: 1.12,
              }}
            >
              Assess knowledge with{' '}
              <span style={{ color: 'var(--color-primary)' }}>precision, speed,</span> and
              instant clarity.
            </h1>

            <p style={{ fontSize: '1.08rem', color: 'var(--color-ink-secondary)', maxWidth: 560 }}>
              QuizCraft empowers students and educators with timed multiple-choice assessments,
              tamper-proof server grading, live progress persistence, and comprehensive analytics
              in one refined workspace.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
              <Link to={primaryCta} className="btn btn-primary btn-lg">
                <span>{isAuthenticated ? 'Open Workspace' : 'Start Free Assessment'}</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/about" className="btn btn-secondary btn-lg">
                Explore Platform
              </Link>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 24,
                paddingTop: 12,
                color: 'var(--color-ink-muted)',
                fontSize: '0.88rem',
                fontWeight: 500,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} color="var(--color-success)" />
                Server-Verified Grading
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} color="var(--color-success)" />
                Auto-Save & Recovery
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} color="var(--color-success)" />
                Role-Based Dashboards
              </span>
            </div>
          </div>

          {/* Interactive-style Preview Card */}
          <div className="card" style={{ padding: 26, boxShadow: 'var(--shadow-lg)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 16,
                borderBottom: '1px solid var(--color-border)',
                marginBottom: 18,
              }}
            >
              <div>
                <span className="badge badge-primary" style={{ marginBottom: 6 }}>
                  JavaScript & ES6+
                </span>
                <h3 style={{ fontSize: '1.05rem' }}>Question 03 of 10</h3>
              </div>
              <div className="timer-pill">
                <Clock size={16} color="var(--color-primary)" />
                <span>08:42</span>
              </div>
            </div>

            <p style={{ fontWeight: 600, fontSize: '1rem', marginBottom: 16 }}>
              Which microtask queue drains immediately after the synchronous call stack clears?
            </p>

            <div style={{ display: 'grid', gap: 10 }}>
              {[
                { label: 'A', text: 'setTimeout timer callbacks', active: false },
                { label: 'B', text: 'Promise .then() reaction callbacks', active: true },
                { label: 'C', text: 'setInterval periodic handlers', active: false },
                { label: 'D', text: 'DOM resize observer events', active: false },
              ].map((opt) => (
                <div
                  key={opt.label}
                  className={`option-btn ${opt.active ? 'selected' : ''}`}
                  style={{ padding: '12px 14px', cursor: 'default' }}
                >
                  <span className="option-letter">{opt.label}</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: opt.active ? 600 : 400 }}>
                    {opt.text}
                  </span>
                </div>
              ))}
            </div>

            <div
              style={{
                marginTop: 18,
                paddingTop: 14,
                borderTop: '1px solid var(--color-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.82rem',
                color: 'var(--color-ink-muted)',
              }}
            >
              <span>Progress auto-saved</span>
              <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>
                6 / 10 Answered
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section section-subtle">
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 48px' }}>
            <span className="badge badge-primary" style={{ marginBottom: 12 }}>
              Platform Capabilities
            </span>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', marginBottom: 14 }}>
              Built like a production assessment suite
            </h2>
            <p style={{ color: 'var(--color-ink-secondary)' }}>
              Every workflow is engineered for academic integrity, fast evaluation, and clean
              usability for both learners and instructors.
            </p>
          </div>

          <div className="grid-3">
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card card-hover card-padded">
                  <div
                    className="kpi-icon"
                    style={{
                      background: 'var(--color-primary-soft)',
                      color: 'var(--color-primary)',
                      marginBottom: 16,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: 8 }}>{item.title}</h3>
                  <p style={{ color: 'var(--color-ink-secondary)', fontSize: '0.92rem' }}>
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section">
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 48px' }}>
            <span className="badge badge-neutral" style={{ marginBottom: 12 }}>
              How It Works
            </span>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', marginBottom: 14 }}>
              From sign-up to verified insights in minutes
            </h2>
          </div>

          <div className="grid-4">
            {steps.map((step) => (
              <div key={step.number} className="card card-padded">
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    color: 'var(--color-primary)',
                    marginBottom: 12,
                  }}
                >
                  STEP {step.number}
                </div>
                <h3 style={{ fontSize: '1.05rem', marginBottom: 8 }}>{step.title}</h3>
                <p style={{ color: 'var(--color-ink-secondary)', fontSize: '0.9rem' }}>
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiz Categories */}
      <section className="section section-subtle">
        <div className="container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: 16,
              marginBottom: 36,
            }}
          >
            <div>
              <span className="badge badge-primary" style={{ marginBottom: 10 }}>
                Curated Tracks
              </span>
              <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.2rem)' }}>
                Available Quiz Categories
              </h2>
            </div>
            <Link to="/register" className="btn btn-secondary">
              <BookOpen size={16} />
              <span>Browse All Quizzes</span>
            </Link>
          </div>

          <div className="grid-4">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <div key={cat.name} className="card card-hover card-padded">
                  <div
                    className="kpi-icon"
                    style={{
                      background: `${cat.tone}14`,
                      color: cat.tone,
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '1.05rem', marginBottom: 4 }}>{cat.name}</h3>
                  <p style={{ fontSize: '0.88rem', color: 'var(--color-ink-muted)' }}>
                    {cat.count}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits & Final CTA */}
      <section className="section">
        <div className="container">
          <div
            className="card"
            style={{
              padding: '44px 36px',
              background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
              color: '#ffffff',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 36,
              alignItems: 'center',
            }}
          >
            <div>
              <h2 style={{ color: '#ffffff', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', marginBottom: 14 }}>
                Why educators and students choose QuizCraft
              </h2>
              <p style={{ color: '#cbd5e1', marginBottom: 24 }}>
                Eliminate paper grading bottlenecks and give learners immediate, structured
                feedback after every quiz attempt.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <Link to={primaryCta} className="btn btn-primary btn-lg">
                  <span>{isAuthenticated ? 'Go to Dashboard' : 'Create Student Account'}</span>
                  <ArrowRight size={18} />
                </Link>
                <Link
                  to="/contact"
                  className="btn btn-lg"
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    color: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                  }}
                >
                  Contact Team
                </Link>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 14 }}>
              {benefits.map((benefit) => (
                <div
                  key={benefit}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    background: 'rgba(255, 255, 255, 0.06)',
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                  }}
                >
                  <CheckCircle2 size={18} color="#34d399" style={{ marginTop: 2, flexShrink: 0 }} />
                  <span style={{ fontSize: '0.92rem', color: '#e2e8f0' }}>{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
