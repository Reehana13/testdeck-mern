import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { ErrorState, Field, PageHeader, SelectField, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { PRIORITIES } from '../utils/constants.js';

const empty = { title: '', area: '', priority: 'Medium', preconditions: '', steps: '', expectedResult: '', evidence: '' };
const required = { title: 'Title', area: 'Functional area', steps: 'Test steps', expectedResult: 'Expected result' };

export function validateTestCase(form) {
  return Object.fromEntries(
    Object.entries(required)
      .filter(([k]) => !form[k]?.trim())
      .map(([k, label]) => [k, `${label} is required`]),
  );
}

export default function TestCaseFormPage() {
  const { project } = useOutletContext();
  const { testCaseId } = useParams();
  const editing = Boolean(testCaseId);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState(null);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const notify = useToast();
  const navigate = useNavigate();
  const listPath = `/projects/${project._id}/test-cases`;

  useEffect(() => {
    if (!editing) return;
    api
      .getTestCase(project._id, testCaseId)
      .then(({ testCase }) => setForm(Object.fromEntries(Object.keys(empty).map((k) => [k, testCase[k] ?? '']))))
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, [editing, project._id, testCaseId]);

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const local = validateTestCase(form);
    setErrors(local);
    if (Object.keys(local).length) return;
    setSaving(true);
    try {
      const { testCase } = editing
        ? await api.updateTestCase(project._id, testCaseId, form)
        : await api.createTestCase(project._id, form);
      notify(`${testCase.code} ${editing ? 'updated' : 'created'}`);
      navigate(`${listPath}/${testCase._id}`);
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
      <PageHeader title={editing ? 'Edit test case' : 'New test case'} back={{ to: listPath, label: 'Test cases' }} />
      <form className="card form-grid" onSubmit={onSubmit} noValidate aria-label="Test case form">
        <Field label="Test scenario" name="title" value={form.title} onChange={onChange} error={errors.title} className="span-2" placeholder="e.g. Index a repository that uses arrow functions" />
        <Field label="Functional area" name="area" value={form.area} onChange={onChange} error={errors.area} placeholder="e.g. Repository indexing" list="areas" />
        <SelectField label="Priority" name="priority" value={form.priority} onChange={onChange} options={PRIORITIES} error={errors.priority} />
        <Field label="Preconditions" name="preconditions" as="textarea" rows={2} value={form.preconditions} onChange={onChange} className="span-2" />
        <Field label="Test steps" name="steps" as="textarea" rows={5} value={form.steps} onChange={onChange} error={errors.steps} className="span-2" placeholder={'1. …\n2. …'} />
        <Field label="Expected result" name="expectedResult" as="textarea" rows={3} value={form.expectedResult} onChange={onChange} error={errors.expectedResult} className="span-2" />
        <Field label="Evidence / notes" name="evidence" value={form.evidence} onChange={onChange} className="span-2" placeholder="Link or file name of screenshot, log, recording" />
        <div className="form-actions span-2">
          <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create test case'}</button>
        </div>
      </form>
    </>
  );
}
