import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { ErrorState, Field, PageHeader, SelectField, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { BUG_PRIORITIES, BUG_STATUSES, BUG_TYPES, SEVERITIES } from '../utils/constants.js';

const empty = {
  title: '', type: 'Defect', severity: 'Medium', priority: 'P3', status: 'Open', description: '', environment: '',
  stepsToReproduce: '', expectedResult: '', actualResult: '', evidence: '', retestNotes: '', linkedTestCases: [],
};

export default function BugFormPage() {
  const { project } = useOutletContext();
  const { bugId } = useParams();
  const [search] = useSearchParams();
  const editing = Boolean(bugId);
  const [form, setForm] = useState(empty);
  const [testCases, setTestCases] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const notify = useToast();
  const navigate = useNavigate();
  const listPath = `/projects/${project._id}/bugs`;

  useEffect(() => {
    const fromTestCase = search.get('testCase');
    Promise.all([
      api.listTestCases(project._id, { limit: 200 }),
      editing ? api.getBug(project._id, bugId) : fromTestCase ? api.getTestCase(project._id, fromTestCase) : null,
    ])
      .then(([tcs, record]) => {
        setTestCases(tcs.items);
        if (editing) {
          const { bug } = record;
          setForm({ ...Object.fromEntries(Object.keys(empty).map((k) => [k, bug[k] ?? empty[k]])), linkedTestCases: bug.linkedTestCases.map((t) => t._id) });
        } else if (record) {
          // Pre-fill a new bug from the failed test case.
          const tc = record.testCase;
          setForm({
            ...empty,
            title: `${tc.title} — fails`,
            stepsToReproduce: tc.steps,
            expectedResult: tc.expectedResult,
            actualResult: tc.actualResult,
            evidence: tc.evidence,
            linkedTestCases: [tc._id],
          });
        }
      })
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, [editing, bugId, project._id, search]);

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };
  const toggleLink = (id) =>
    setForm((f) => ({
      ...f,
      linkedTestCases: f.linkedTestCases.includes(id) ? f.linkedTestCases.filter((x) => x !== id) : [...f.linkedTestCases, id],
    }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!form.title.trim()) local.title = 'Title is required';
    if (form.status === 'Verified' && !form.retestNotes.trim()) local.retestNotes = 'Retest notes are required to mark a bug as Verified';
    setErrors(local);
    if (Object.keys(local).length) return;
    setSaving(true);
    try {
      const { bug } = editing ? await api.updateBug(project._id, bugId, form) : await api.createBug(project._id, form);
      notify(`${bug.code} ${editing ? 'updated' : 'logged'}`);
      navigate(`${listPath}/${bug._id}`);
    } catch (err) {
      setErrors(err.fieldErrors || {});
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;
  if (loadError) return <ErrorState error={loadError} />;

  return (
    <>
      <PageHeader title={editing ? 'Edit bug' : 'Log a bug'} back={{ to: listPath, label: 'Bugs' }} />
      <form className="card form-grid" onSubmit={onSubmit} noValidate aria-label="Bug form">
        <Field label="Title" name="title" value={form.title} onChange={onChange} error={errors.title} className="span-2" placeholder="[Component] What is wrong" />
        <SelectField label="Type" name="type" value={form.type} onChange={onChange} options={BUG_TYPES} />
        <SelectField label="Status" name="status" value={form.status} onChange={onChange} options={BUG_STATUSES} />
        <SelectField label="Severity" name="severity" value={form.severity} onChange={onChange} options={SEVERITIES} />
        <SelectField label="Priority" name="priority" value={form.priority} onChange={onChange} options={BUG_PRIORITIES} />
        <Field label="Description" name="description" as="textarea" rows={3} value={form.description} onChange={onChange} className="span-2" />
        <Field label="Environment" name="environment" value={form.environment} onChange={onChange} className="span-2" placeholder="OS, app/extension version, browser…" />
        <Field label="Steps to reproduce" name="stepsToReproduce" as="textarea" rows={5} value={form.stepsToReproduce} onChange={onChange} className="span-2" />
        <Field label="Expected result" name="expectedResult" as="textarea" rows={2} value={form.expectedResult} onChange={onChange} />
        <Field label="Actual result" name="actualResult" as="textarea" rows={2} value={form.actualResult} onChange={onChange} />
        <Field label="Evidence" name="evidence" value={form.evidence} onChange={onChange} className="span-2" placeholder="Screenshot / log / recording reference" />
        <Field label="Retest & regression notes" name="retestNotes" as="textarea" rows={2} value={form.retestNotes} onChange={onChange} error={errors.retestNotes} className="span-2" hint="Required before a bug can be marked Verified" />
        <fieldset className="span-2 link-picker">
          <legend>Linked test cases {errors.linkedTestCases && <span className="field-error">{errors.linkedTestCases}</span>}</legend>
          {testCases.length === 0 ? (
            <p className="muted">No test cases in this project.</p>
          ) : (
            <div className="checkbox-list">
              {testCases.map((tc) => (
                <label key={tc._id} className="checkbox">
                  <input type="checkbox" checked={form.linkedTestCases.includes(tc._id)} onChange={() => toggleLink(tc._id)} />
                  <span className="mono">{tc.code}</span> {tc.title}
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <div className="form-actions span-2">
          <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Log bug'}</button>
        </div>
      </form>
    </>
  );
}
