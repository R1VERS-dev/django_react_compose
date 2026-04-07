export default function TextField({ id, label, error, touched, ...props }) {
  return (
    <div className="mb-3">
      {label && <label htmlFor={id} className="form-label text-muted small fw-semibold mb-1">{label}</label>}
      <input
        id={id}
        className={`form-control form-control-lg ${touched && error ? "is-invalid" : ""} ${touched && !error ? "is-valid" : ""}`}
        style={{ borderRadius: '10px', border: '1px solid rgba(0,0,0,0.1)', background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(5px)' }}
        {...props}
      />
      {touched && error && <div className="invalid-feedback small">{error}</div>}
    </div>
  );
}