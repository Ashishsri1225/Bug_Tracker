import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';
import { Topbar } from '../components/layout/Topbar';
import { IssueFormModal } from '../components/issues/IssueFormModal';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickIssueOpen, setQuickIssueOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-area">
        <Topbar
          onMenuClick={() => setSidebarOpen(true)}
          onQuickCreateIssue={() => setQuickIssueOpen(true)}
        />
        <main className="page-content">
          <Outlet />
        </main>
      </div>

      <IssueFormModal
        isOpen={quickIssueOpen}
        onClose={() => setQuickIssueOpen(false)}
        onSaved={(issue) => {
          setQuickIssueOpen(false);
          navigate(`/issues/${issue._id}`);
        }}
      />
    </div>
  );
}
