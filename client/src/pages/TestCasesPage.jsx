import { useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { Badge, EmptyState, ErrorState, Pagination, Spinner } from '../components/ui.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { PRIORITIES, TEST_STATUSES } from '../utils/constants.js';

export default function TestCasesPage() {
  const { project } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const filters = {
    status: params.get('status') || '',
    area: params.get('area') || '',
    priority: params.get('priority') || '',
    q: params.get('q') || '',
    page: Number(params.get('page')) || 1,
  };
  const [search, setSearch] = useState(filters.q);
  const { data, error, loading, reload } = useAsync(
    () => api.listTestCases(project._id, { ...filters, limit: 25 }),
    [project._id, params.toString()],
  );

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  // Debounce free-text search so we don't fire a request per keystroke.
  useEffect(() => {
    if (search === filters.q) return undefined;
    const t = setTimeout(() => setFilter('q', search.trim()), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const hasFilters = filters.status || filters.area || filters.priority || filters.q;

  return (
    <>
      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder="Search by ID, title or area…"
          aria-label="Search test cases"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Filter by status" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          {TEST_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Filter by area" value={filters.area} onChange={(e) => setFilter('area', e.target.value)}>
          <option value="">All areas</option>
          {(data?.areas || []).map((a) => <option key={a}>{a}</option>)}
        </select>
        <select aria-label="Filter by priority" value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        {hasFilters && <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setParams({}); }}>Clear</button>}
        <Link to="new" className="btn btn-primary push-right">New test case</Link>
      </div>

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No matching test cases' : 'No test cases yet'}
          action={!hasFilters && <Link to="new" className="btn btn-primary">Write a test case</Link>}
        >
          {hasFilters ? 'Try a different filter or search term.' : 'Describe a scenario, its steps and the expected result.'}
        </EmptyState>
      ) : (
        <div className="card table-card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>ID</th><th>Scenario</th><th>Area</th><th>Priority</th><th>Status</th></tr>
              </thead>
              <tbody>
                {data.items.map((tc) => (
                  <tr key={tc._id}>
                    <td className="mono"><Link to={tc._id}>{tc.code}</Link></td>
                    <td><Link to={tc._id} className="row-title">{tc.title}</Link></td>
                    <td className="muted">{tc.area}</td>
                    <td><Badge value={tc.priority} /></td>
                    <td><Badge value={tc.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-foot">
            <span className="muted">{data.total} test case{data.total === 1 ? '' : 's'}</span>
            <Pagination page={data.page} pages={data.pages} onChange={(p) => setFilter('page', String(p))} />
          </div>
        </div>
      )}
    </>
  );
}
