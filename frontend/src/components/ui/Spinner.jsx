export default function Spinner({ size = "sm", ...props }) {
  return (
    <div className={`spinner-border spinner-border-${size}`} role="status" {...props}>
      <span className="visually-hidden">Loading...</span>
    </div>
  );
}