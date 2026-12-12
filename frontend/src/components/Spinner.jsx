export function Spinner({ size = 28, label = 'Loading...' }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: '48px 16px',
        color: 'var(--color-ink-muted)',
      }}
      role="status"
      aria-live="polite"
    >
      <div className="spinner" style={{ width: size, height: size }} />
      {label && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{label}</span>}
    </div>
  );
}

export function FullPageLoader({ label = 'Restoring session...' }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--color-bg)',
      }}
    >
      <Spinner size={36} label={label} />
    </div>
  );
}
