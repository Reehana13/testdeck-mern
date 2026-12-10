import { useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { Badge, Detail, ErrorState, Field, PageHeader, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate } from '../utils/constants.js';

function RunForm({ projectId, testCase, onRecorded }) {
  const [status, setStatus] = useState('');
  const [actualResult, setActualResult] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const notify = useToast();

  const submit = async (e) => {
    e.preventDefault();
    if (status !== 'Pass' && !actualResult.trim()) {
      setError('Describe the actual result when a run fails or is blocked');
      return;
    }
    setSaving(true);
    try {
      await api.recordRun(projectId, testCase._id, { status, actualResult, notes });
      notify(`${testCase.code} marked ${status}`);
      setStatus('');
      setActualResult('');
      setNotes('');
      setError('');
      onRecorded();
    } catch (err) {
      setError(err.fieldErrors?.actualResult || err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card run-form" onSubmit={submit} aria-label="Record a run">
      <h2>Record a run</h2>
      <div className="run-buttons" role="group" aria-label="Run result">
        {['Pass', 'Fail', 'Blocked'].map((s) => (
          <button
            type="button"
            key={s}
            className={`btn run-${s.toLowerCase()} ${status === s ? 'active' : ''}`}
            aria-pressed={status === s}
            onClick={() => { setStatus(s); setError(''); }}
          >
            {s}
          </button>
        ))}
      </div>
      {status && (
        <>
          <Field
            label={status === 'Pass' ? 'Actual result (optional)' : 'Actual result'}
            name="actualResult"
            as="textarea"
            rows={3}
            value={actualResult}
            onChange={(e) => { setActualResult(e.target.value); setError(''); }}
            error={error}
            placeholder={status === 'Pass' ? 'Defaults to the expected result' : 'What actually happened?'}
          />
          <Field label="Notes" name="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Build, environment, retest context…" />
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : `Save ${status} result`}</button>
        </>
      )}
    </form>
  );
}

export default function TestCaseDetailPage() {
  const { project } = useOutletContext();
  const { testCaseId } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const { data, error, loading, reload } = useAsync(() => api.getTestCase(project._id, testCaseId), [project._id, testCaseId]);
  const listPath = `/projects/${project._id}/test-cases`;

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} />;
  const { testCase: tc, linkedBugs } = data;

  const onDelete = async () => {
    if (!window.confirm(`Delete ${tc.code}? Linked bugs will be unlinked.`)) return;
    try {
      await api.deleteTestCase(project._id, tc._id);
      notify(`${tc.code} deleted`);
      navigate(listPath);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <PageHeader
        title={<><span className="mono muted">{tc.code}</span> {tc.title}</>}
        back={{ to: listPath, label: 'Test cases' }}
        actions={
          <>
            {tc.status === 'Fail' && (
              <Link className="btn" to={`/projects/${project._id}/bugs/new?testCase=${tc._id}`}>Log bug</Link>
            )}
            <Link className="btn" to="edit">Edit</Link>
            <button className="btn btn-danger" onClick={onDelete}>Delete</button>
          </>
        }
      />
      <div className="detail-grid">
        <section className="card">
          <dl className="details">
            <Detail label="Status"><Badge value={tc.status} /></Detail>
            <Detail label="Priority"><Badge value={tc.priority} /></Detail>
            <Detail label="Functional area">{tc.area}</Detail>
            <Detail label="Last run">{formatDate(tc.lastRunAt)}</Detail>
          </dl>
          <dl className="details stacked">
            <Detail label="Preconditions"><p className="pre">{tc.preconditions}</p></Detail>
            <Detail label="Test steps"><p className="pre">{tc.steps}</p></Detail>
            <Detail label="Expected result"><p className="pre">{tc.expectedResult}</p></Detail>
            <Detail label="Actual result"><p className="pre">{tc.actualResult}</p></Detail>
            <Detail label="Evidence"><p className="pre">{tc.evidence}</p></Detail>
          </dl>
        </section>
        <aside className="side">
          <RunForm projectId={project._id} testCase={tc} onRecorded={reload} />
          <section className="card">
            <h2>Linked bugs</h2>
            {linkedBugs.length === 0 ? (
              <p className="muted">No bugs linked to this test case.</p>
            ) : (
              <ul className="link-list">
                {linkedBugs.map((b) => (
                  <li key={b._id}>
                    <Link to={`/projects/${project._id}/bugs/${b._id}`}><span className="mono">{b.code}</span> {b.title}</Link>
                    <Badge value={b.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card">
            <h2>Run history</h2>
            {tc.runs.length === 0 ? (
              <p className="muted">Not executed yet.</p>
            ) : (
              <ol className="timeline">
                {tc.runs.slice().reverse().map((r) => (
                  <li key={r._id}>
                    <Badge value={r.status} />
                    <span className="muted small">{formatDate(r.executedAt)} · {r.executedBy?.name || 'Unknown'}</span>
                    {r.actualResult && <p className="pre small">{r.actualResult}</p>}
                    {r.notes && <p className="muted small">{r.notes}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
