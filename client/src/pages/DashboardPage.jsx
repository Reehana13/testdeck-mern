import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { api } from '../api/client.js';
import { ErrorState, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { SEVERITIES, TEST_STATUSES } from '../utils/constants.js';

const statusColor = { Pass: 'var(--green)', Fail: 'var(--red)', Blocked: 'var(--amber)', 'Not Run': 'var(--gray-bar)' };

function StatCard({ label, value, sub, tone }) {
  return (
    <div className={`card stat ${tone ? `stat-${tone}` : ''}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

async function download(projectId, type, notify) {
  try {
    const res = await api.exportCsv(projectId, type);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = /filename="(.+)"/.exec(res.headers.get('content-disposition') || '')?.[1] || `${type}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    notify(err.message, 'error');
  }
}

export default function DashboardPage() {
  const { project } = useOutletContext();
  const notify = useToast();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useAsync(() => api.getSummary(project._id), [project._id]);

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { tests, coverage, bugs } = data.summary;
  const maxSeverity = Math.max(1, ...SEVERITIES.map((s) => bugs.bySeverity[s] || 0));

  const onDelete = async () => {
    if (!window.confirm(`Delete project ${project.key} and all of its test cases and bugs? This cannot be undone.`)) return;
    try {
      await api.deleteProject(project._id);
      notify(`Project ${project.key} deleted`);
      navigate('/');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <div className="stats-row">
        <StatCard label="Test cases" value={tests.total} sub={`${tests.executed} executed`} />
        <StatCard label="Pass rate" value={`${tests.passRate}%`} sub="of executed tests" tone="green" />
        <StatCard label="Execution progress" value={`${tests.executionProgress}%`} sub={`${tests.byStatus['Not Run']} not run`} />
        <StatCard label="Open bugs" value={bugs.open} sub={`${bugs.total} logged in total`} tone={bugs.open ? 'red' : undefined} />
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="section-head">
            <h2>Scenario coverage matrix</h2>
            <Link to="test-cases" className="btn btn-ghost btn-sm">View test cases</Link>
          </div>
          {coverage.length === 0 ? (
            <p className="muted">No test cases yet. <Link to="test-cases/new">Write the first one</Link>.</p>
          ) : (
            <div className="table-wrap">
              <table className="table coverage">
                <thead>
                  <tr>
                    <th>Functional area</th>
                    {TEST_STATUSES.map((s) => <th key={s} className="num">{s}</th>)}
                    <th className="num">Total</th>
                    <th>Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {coverage.map((row) => (
                    <tr key={row.area}>
                      <td><Link to={`test-cases?area=${encodeURIComponent(row.area)}`}>{row.area}</Link></td>
                      {TEST_STATUSES.map((s) => <td key={s} className="num">{row[s] || ''}</td>)}
                      <td className="num"><strong>{row.total}</strong></td>
                      <td>
                        <div className="stacked-bar" aria-label={TEST_STATUSES.map((s) => `${s} ${row[s]}`).join(', ')}>
                          {TEST_STATUSES.map((s) =>
                            row[s] ? <span key={s} style={{ width: `${(row[s] / row.total) * 100}%`, background: statusColor[s] }} /> : null,
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="legend">
            {TEST_STATUSES.map((s) => (
              <span key={s}><i style={{ background: statusColor[s] }} />{s}</span>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="section-head">
            <h2>Defects by severity</h2>
            <Link to="bugs" className="btn btn-ghost btn-sm">View bugs</Link>
          </div>
          <div className="bars">
            {SEVERITIES.slice().reverse().map((s) => (
              <div key={s} className="bar-row">
                <span>{s}</span>
                <div className="bar-track"><div className={`bar-fill sev-${s.toLowerCase()}`} style={{ width: `${((bugs.bySeverity[s] || 0) / maxSeverity) * 100}%` }} /></div>
                <strong>{bugs.bySeverity[s] || 0}</strong>
              </div>
            ))}
          </div>
          <div className="type-chips">
            <span>Defects <strong>{bugs.byType.Defect || 0}</strong></span>
            <span>Usability <strong>{bugs.byType.Usability || 0}</strong></span>
            <span>Feature requests <strong>{bugs.byType['Feature Request'] || 0}</strong></span>
          </div>
          <h3 className="sub-head">Export</h3>
          <div className="actions">
            <button className="btn" onClick={() => download(project._id, 'test-cases', notify)}>Test cases CSV</button>
            <button className="btn" onClick={() => download(project._id, 'bugs', notify)}>Bugs CSV</button>
          </div>
          <h3 className="sub-head">Danger zone</h3>
          <button className="btn btn-danger btn-sm" onClick={onDelete}>Delete project</button>
        </section>
      </div>
    </>
  );
}
