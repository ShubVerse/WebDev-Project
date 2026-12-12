import { Link } from 'react-router-dom';
import { ShieldCheck, Target, Zap, BookOpenCheck, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  const pillars = [
    {
      icon: Target,
      title: 'Purpose-Built Evaluation',
      description:
        'QuizCraft bridges the gap between static classroom tests and modern interactive learning by automating delivery, timing, and score reporting.',
    },
    {
      icon: ShieldCheck,
      title: 'Strict Assessment Integrity',
      description:
        'Answer keys and explanations are never transmitted to the browser during an active quiz. Evaluation happens exclusively on verified backend endpoints.',
    },
    {
      icon: Zap,
      title: 'Zero-Friction Experience',
      description:
        'Students jump straight into clean, one-question-at-a-time interfaces with keyboard-friendly options, live question palettes, and automatic progress saving.',
    },
    {
      icon: BookOpenCheck,
      title: 'Actionable Answer Reviews',
      description:
        'Immediately after submitting, learners see exact mark breakdowns, pass/fail status, time spent, and detailed explanations to close knowledge gaps.',
    },
  ];

  return (
    <div>
      <section className="section">
        <div className="container" style={{ maxWidth: 880 }}>
          <span className="badge badge-primary" style={{ marginBottom: 14 }}>
            About QuizCraft
          </span>
          <h1 style={{ fontSize: 'clamp(2rem, 4vw, 2.9rem)', marginBottom: 18 }}>
            Modernizing online quizzes for students and educators.
          </h1>
          <p style={{ fontSize: '1.08rem', color: 'var(--color-ink-secondary)', marginBottom: 36 }}>
            QuizCraft is a full-stack online assessment platform powered by React, Node.js,
            Express, and MongoDB. It is designed to give institutions, bootcamps, and self-paced
            learners a dependable, secure, and intuitive way to conduct multiple-choice evaluations.
          </p>

          <div className="grid-2" style={{ marginBottom: 48 }}>
            {pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="card card-padded">
                  <div
                    className="kpi-icon"
                    style={{
                      background: 'var(--color-primary-soft)',
                      color: 'var(--color-primary)',
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '1.12rem', marginBottom: 8 }}>{pillar.title}</h3>
                  <p style={{ color: 'var(--color-ink-secondary)', fontSize: '0.94rem' }}>
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div
            className="card card-padded"
            style={{
              background: 'var(--color-surface-subtle)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
            }}
          >
            <div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: 6 }}>
                Ready to experience QuizCraft?
              </h3>
              <p style={{ color: 'var(--color-ink-secondary)', fontSize: '0.94rem' }}>
                Create a free student account and attempt a timed assessment right now.
              </p>
            </div>
            <Link to="/register" className="btn btn-primary">
              <span>Get Started</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
