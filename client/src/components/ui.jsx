import { Link } from 'react-router-dom';

const toneFor = {
  Pass: 'green', Verified: 'green', Closed: 'gray', Fixed: 'blue',
  Fail: 'red', Open: 'red', Critical: 'red', P1: 'red',
  Blocked: 'amber', 'In Progress': 'amber', High: 'amber', P2: 'amber',
  'Not Run': 'gray', "Won't Fix": 'gray', Low: 'gray', P4: 'gray',
  Medium: 'blue', P3: 'blue', Defect: 'red', Usability: 'violet', 'Feature Request': 'blue',
};

export function Badge({ value }) {
  return <span className={`badge badge-${toneFor[value] || 'gray'}`}>{value}</span>;
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="empty error-state" role="alert">
      <h3>Something went wrong</h3>
      <p>{error?.message || 'Unexpected error'}</p>
      {onRetry && <button className="btn" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Field({ label, name, error, hint, as = 'input', children, className = '', ...props }) {
  const Tag = as;
  const id = `f-${name}`;
  return (
    <div className={`field ${className} ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children ? (
        <Tag id={id} name={name} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} {...props}>
          {children}
        </Tag>
      ) : (
        <Tag id={id} name={name} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} {...props} />
      )}
      {hint && !error && <small className="hint">{hint}</small>}
      {error && <small className="field-error" id={`${id}-err`}>{error}</small>}
    </div>
  );
}

export function SelectField({ options, ...props }) {
  return (
    <Field as="select" {...props}>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </Field>
  );
}

export function PageHeader({ title, subtitle, back, actions }) {
  return (
    <div className="page-header">
      <div>
        {back && <Link className="back-link" to={back.to}>← {back.label}</Link>}
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button className="btn btn-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn btn-ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

export function Detail({ label, children }) {
  return (
    <div className="detail">
      <dt>{label}</dt>
      <dd>{children || <span className="muted">—</span>}</dd>
    </div>
  );
}
