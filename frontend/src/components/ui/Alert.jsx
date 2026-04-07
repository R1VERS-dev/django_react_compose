export default function Alert({ variant = "info", title, children }) {
  // Apple Minimalist styling support via basic bootstrap extensions or inline styles
  return (
    <div className={`alert alert-${variant} d-flex align-items-center mb-4`} role="alert" style={{ borderRadius: '12px', border: 'none', background: `var(--bs-${variant}-bg-subtle, rgba(0,0,0,0.05))` }}>
      <div>
        {title && <h6 className="alert-heading mb-1 fw-bold">{title}</h6>}
        <div className="small mb-0 opacity-75">{children}</div>
      </div>
    </div>
  );
}