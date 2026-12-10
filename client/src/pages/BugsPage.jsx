import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { Badge, EmptyState, ErrorState, Pagination, Spinner } from '../components/ui.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { BUG_STATUSES, BUG_TYPES, SEVERITIES } from '../utils/constants.js';

export default function BugsPage() {
  const { project } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const filters = {
    type: params.get('type') || '',
    severity: params.get('severity') || '',
    status: params.get('status') || '',
    page: Number(params.get('page')) || 1,
  };
  const { data, error, loading, reload } = useAsync(
    () => api.listBugs(project._id, { ...filters, limit: 25 }),
    [project._id, params.toString()],
  );
  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };
  const hasFilters = filters.type || filters.severity || filters.status;

  return (
    <>
      <div className="toolbar">
        <select aria-label="Filter by type" value={filters.type} onChange={(e) => setFilter('type', e.target.value)}>
          <option value="">All types</option>
          {BUG_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select aria-label="Filter by severity" value={filters.severity} onChange={(e) => setFilter('severity', e.target.value)}>
          <option value="">All severities</option>
          {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Filter by status" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          {BUG_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        {hasFilters && <button className="btn btn-ghost btn-sm" onClick={() => setParams({})}>Clear</button>}
        <Link to="new" className="btn btn-primary push-right">Log bug</Link>
      </div>
      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.items.length === 0 ? (
        <EmptyState title={hasFilters ? 'No matching bugs' : 'No bugs logged'}>
          {hasFilters ? 'Try another filter.' : 'Log defects, usability issues and feature requests here.'}
        </EmptyState>
      ) : (
        <div className="card table-card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>ID</th><th>Title</th><th>Type</th><th>Severity</th><th>Priority</th><th>Status</th><th>Test cases</th></tr>
              </thead>
              <tbody>
                {data.items.map((b) => (
                  <tr key={b._id}>
                    <td className="mono"><Link to={b._id}>{b.code}</Link></td>
                    <td><Link to={b._id} className="row-title">{b.title}</Link></td>
                    <td><Badge value={b.type} /></td>
                    <td><Badge value={b.severity} /></td>
                    <td><Badge value={b.priority} /></td>
                    <td><Badge value={b.status} /></td>
                    <td className="mono small">{b.linkedTestCases.map((t) => t.code).join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-foot">
            <span className="muted">{data.total} item{data.total === 1 ? '' : 's'}</span>
            <Pagination page={data.page} pages={data.pages} onChange={(p) => setFilter('page', String(p))} />
          </div>
        </div>
      )}
    </>
  );
}
