import { useState } from 'react';
import { Mail, MessageSquare, Clock, Send, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

export default function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const nextErrors = {};
    if (form.name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.subject.trim().length < 3) {
      nextErrors.subject = 'Subject must be at least 3 characters.';
    }
    if (form.message.trim().length < 10) {
      nextErrors.message = 'Please enter a message of at least 10 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await api.post('/contact', form);
      setSubmitted(true);
      setForm({ name: '', email: '', subject: '', message: '' });
      toast.success('Your message has been sent successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 1020 }}>
        <div style={{ textAlign: 'center', maxWidth: 600, margin: '0 auto 48px' }}>
          <span className="badge badge-primary" style={{ marginBottom: 12 }}>
            Contact Support
          </span>
          <h1 style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.6rem)', marginBottom: 12 }}>
            Get in touch with our team
          </h1>
          <p style={{ color: 'var(--color-ink-secondary)' }}>
            Questions about student onboarding, educator admin access, or custom assessments?
            Send us a message and we will respond promptly.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 28,
            alignItems: 'start',
          }}
        >
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="card card-padded">
              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div
                  className="kpi-icon"
                  style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}
                >
                  <Mail size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1rem', marginBottom: 4 }}>Email Support</h3>
                  <p style={{ color: 'var(--color-ink-secondary)', fontSize: '0.9rem' }}>
                    support@quizcraft.app
                  </p>
                </div>
              </div>
            </div>

            <div className="card card-padded">
              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div
                  className="kpi-icon"
                  style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}
                >
                  <Clock size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1rem', marginBottom: 4 }}>Response Window</h3>
                  <p style={{ color: 'var(--color-ink-secondary)', fontSize: '0.9rem' }}>
                    Monday – Friday, within 24 business hours.
                  </p>
                </div>
              </div>
            </div>

            <div className="card card-padded">
              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div
                  className="kpi-icon"
                  style={{ background: 'var(--color-success-soft)', color: 'var(--color-success)' }}
                >
                  <MessageSquare size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1rem', marginBottom: 4 }}>Institutional Onboarding</h3>
                  <p style={{ color: 'var(--color-ink-secondary)', fontSize: '0.9rem' }}>
                    Ask about configuring administrator credentials and seeding curriculum banks.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="card card-padded">
            {submitted ? (
              <div style={{ textAlign: 'center', paddingBlock: 28 }}>
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: '50%',
                    background: 'var(--color-success-soft)',
                    color: 'var(--color-success)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16,
                  }}
                >
                  <CheckCircle2 size={28} />
                </div>
                <h3 style={{ fontSize: '1.25rem', marginBottom: 8 }}>Message Received</h3>
                <p style={{ color: 'var(--color-ink-secondary)', marginBottom: 22 }}>
                  Thank you for contacting QuizCraft. Our team has logged your inquiry.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSubmitted(false)}
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: 18 }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-name">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    className={`form-input ${errors.name ? 'is-error' : ''}`}
                    placeholder="Alex Morgan"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                  {errors.name && <span className="form-error">{errors.name}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="contact-email">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    className={`form-input ${errors.email ? 'is-error' : ''}`}
                    placeholder="alex@university.edu"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                  {errors.email && <span className="form-error">{errors.email}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="contact-subject">
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    className={`form-input ${errors.subject ? 'is-error' : ''}`}
                    placeholder="Course assessment inquiry"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  />
                  {errors.subject && <span className="form-error">{errors.subject}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="contact-message">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    className={`form-textarea ${errors.message ? 'is-error' : ''}`}
                    placeholder="Tell us how we can help..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                  {errors.message && <span className="form-error">{errors.message}</span>}
                </div>

                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Send size={16} />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
