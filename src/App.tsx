import { Routes, Route } from 'react-router-dom';
import { Dashboard } from './components/dashboard/Dashboard.js';
import { ProjectWorkspace } from './components/workspace/ProjectWorkspace.js';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/project/:projectId" element={<ProjectWorkspace />} />
    </Routes>
  );
}

export default App;
