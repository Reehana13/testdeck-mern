import { NavLink, Outlet, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAsync } from '../hooks/useAsync.js';
import { ErrorState, Spinner } from './ui.jsx';

export default function ProjectLayout() {
  const { projectId } = useParams();
  const { data, error, loading, reload } = useAsync(() => api.getProject(projectId), [projectId]);

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { project } = data;

  return (
    <>
      <div className="project-bar">
        <div>
          <span className="project-key">{project.key}</span>
          <strong>{project.name}</strong>
          {project.repoUrl && (
            <a className="repo-link" href={project.repoUrl} target="_blank" rel="noreferrer">{project.repoUrl.replace(/^https?:\/\//, '')}</a>
          )}
        </div>
        <nav className="tabs" aria-label="Project sections">
          <NavLink to={`/projects/${projectId}`} end>Dashboard</NavLink>
          <NavLink to={`/projects/${projectId}/test-cases`}>Test cases</NavLink>
          <NavLink to={`/projects/${projectId}/bugs`}>Bugs</NavLink>
        </nav>
      </div>
      <Outlet context={{ project }} />
    </>
  );
}
