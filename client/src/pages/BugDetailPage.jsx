import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { Badge, Detail, ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { BUG_STATUSES, formatDate } from '../utils/constants.js';

export default function BugDetailPage() {
  const { project } = useOutletContext();
  const { bugId } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const { data, error, loading, reload } = useAsync(() => api.getBug(project._id, bugId), [project._id, bugId]);
  const listPath = `/projects/${project._id}/bugs`;

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} />;
  const { bug } = data;

  const changeStatus = async (status) => {
    try {
      await api.updateBug(project._id, bug._id, { status });
      notify(`${bug.code} → ${status}`);
      reload();
    } catch (err) {
      notify(err.fieldErrors?.retestNotes || err.message, 'error');
    }
  };

  const onDelete = async () => {
    if (!window.confirm(`Delete ${bug.code}?`)) return;
    try {
      await api.deleteBug(project._id, bug._id);
      notify(`${bug.code} deleted`);
      navigate(listPath);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <PageHeader
        title={<><span className="mono muted">{bug.code}</span> {bug.title}</>}
        back={{ to: listPath, label: 'Bugs' }}
        actions={
          <>
            <select aria-label="Change status" value={bug.status} onChange={(e) => changeStatus(e.target.value)}>
              {BUG_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <Link className="btn" to="edit">Edit</Link>
            <button className="btn btn-danger" onClick={onDelete}>Delete</button>
          </>
        }
      />
      <div className="detail-grid">
        <section className="card">
          <dl className="details">
            <Detail label="Type"><Badge value={bug.type} /></Detail>
            <Detail label="Severity"><Badge value={bug.severity} /></Detail>
            <Detail label="Priority"><Badge value={bug.priority} /></Detail>
            <Detail label="Status"><Badge value={bug.status} /></Detail>
          </dl>
          <dl className="details stacked">
            <Detail label="Description"><p className="pre">{bug.description}</p></Detail>
            <Detail label="Environment"><p className="pre">{bug.environment}</p></Detail>
            <Detail label="Steps to reproduce"><p className="pre">{bug.stepsToReproduce}</p></Detail>
            <Detail label="Expected result"><p className="pre">{bug.expectedResult}</p></Detail>
            <Detail label="Actual result"><p className="pre">{bug.actualResult}</p></Detail>
            <Detail label="Evidence"><p className="pre">{bug.evidence}</p></Detail>
            <Detail label="Retest & regression"><p className="pre">{bug.retestNotes}</p></Detail>
          </dl>
        </section>
        <aside className="side">
          <section className="card">
            <h2>Linked test cases</h2>
            {bug.linkedTestCases.length === 0 ? (
              <p className="muted">None linked.</p>
            ) : (
              <ul className="link-list">
                {bug.linkedTestCases.map((t) => (
                  <li key={t._id}>
                    <Link to={`/projects/${project._id}/test-cases/${t._id}`}><span className="mono">{t.code}</span> {t.title}</Link>
                    <Badge value={t.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card small">
            <Detail label="Reported by">{bug.reportedBy?.name}</Detail>
            <Detail label="Created">{formatDate(bug.createdAt)}</Detail>
            <Detail label="Updated">{formatDate(bug.updatedAt)}</Detail>
          </section>
        </aside>
      </div>
    </>
  );
}
