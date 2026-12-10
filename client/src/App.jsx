import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProjectLayout from './components/ProjectLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AuthPage from './pages/AuthPage.jsx';
import BugDetailPage from './pages/BugDetailPage.jsx';
import BugFormPage from './pages/BugFormPage.jsx';
import BugsPage from './pages/BugsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProjectsPage from './pages/ProjectsPage.jsx';
import TestCaseDetailPage from './pages/TestCaseDetailPage.jsx';
import TestCaseFormPage from './pages/TestCaseFormPage.jsx';
import TestCasesPage from './pages/TestCasesPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<ProjectsPage />} />
          <Route path="projects/:projectId" element={<ProjectLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="test-cases" element={<TestCasesPage />} />
            <Route path="test-cases/new" element={<TestCaseFormPage />} />
            <Route path="test-cases/:testCaseId" element={<TestCaseDetailPage />} />
            <Route path="test-cases/:testCaseId/edit" element={<TestCaseFormPage />} />
            <Route path="bugs" element={<BugsPage />} />
            <Route path="bugs/new" element={<BugFormPage />} />
            <Route path="bugs/:bugId" element={<BugDetailPage />} />
            <Route path="bugs/:bugId/edit" element={<BugFormPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
