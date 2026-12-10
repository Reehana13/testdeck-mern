import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { EmptyState, ErrorState, Field, PageHeader, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';

const emptyForm = { name: '', key: '', description: '', repoUrl: '' };

export default function ProjectsPage() {
  const { data, error, loading, reload } = useAsync(() => api.listProjects(), []);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const notify = useToast();
  const navigate = useNavigate();

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: name === 'key' ? value.toUpperCase() : value });
    setErrors({ ...errors, [name]: '' });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!form.name.trim()) local.name = 'Project name is required';
    if (!/^[A-Z][A-Z0-9]{1,5}$/.test(form.key)) local.key = 'Key must be 2–6 letters/digits and start with a letter';
    setErrors(local);
    if (Object.keys(local).length) return;
    setSaving(true);
    try {
      const { project } = await api.createProject(form);
      notify(`Project ${project.key} created`);
      navigate(`/projects/${project._id}`);
    } catch (err) {
      setErrors(err.fieldErrors?.key || err.fieldErrors?.name ? err.fieldErrors : { key: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle="Each project holds the test cases and defects for one product under test."
        actions={!showForm && <button className="btn btn-primary" onClick={() => setShowForm(true)}>New project</button>}
      />
      {showForm && (
        <form className="card form-grid" onSubmit={onSubmit} noValidate aria-label="New project">
          <Field label="Project name" name="name" value={form.name} onChange={onChange} error={errors.name} placeholder="Code0 QA Assessment" />
          <Field label="Key" name="key" value={form.key} onChange={onChange} error={errors.key} placeholder="C0QA" maxLength={6} hint="Short prefix, e.g. C0QA" />
          <Field label="Repository under test (optional)" name="repoUrl" value={form.repoUrl} onChange={onChange} error={errors.repoUrl} placeholder="https://github.com/org/repo" className="span-2" />
          <Field label="Description" name="description" as="textarea" rows={2} value={form.description} onChange={onChange} error={errors.description} className="span-2" />
          <div className="form-actions span-2">
            <button type="button" className="btn btn-ghost" onClick={() => { setShowForm(false); setForm(emptyForm); setErrors({}); }}>Cancel</button>
            <button className="btn btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create project'}</button>
          </div>
        </form>
      )}
      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.projects.length === 0 ? (
        <EmptyState title="No projects yet">Create a project to start writing test cases and logging bugs.</EmptyState>
      ) : (
        <div className="project-grid">
          {data.projects.map((p) => (
            <Link key={p._id} to={`/projects/${p._id}`} className="card project-card">
              <div className="project-card-head">
                <span className="project-key">{p.key}</span>
                <h3>{p.name}</h3>
              </div>
              <p className="muted clamp">{p.description || 'No description'}</p>
              <div className="project-card-stats">
                <span><strong>{p.testCaseCount}</strong> test cases</span>
                <span className={p.openBugCount ? 'text-red' : ''}><strong>{p.openBugCount}</strong> open bugs</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
