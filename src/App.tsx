import { AuthProvider } from './context/AuthContext';
import { CivicProvider, useCivic } from './context/CivicContext';
import { CustomCursor } from './components/CustomCursor';
import { Navbar } from './components/Navbar';
import { CivicAssistant } from './components/CivicAssistant';
import { LandingPage } from './pages/LandingPage';
import { ExplorePage } from './pages/ExplorePage';
import { ReportIssuePage } from './pages/ReportIssuePage';
import { IssueDetailsPage } from './pages/IssueDetailsPage';
import { AuthPage } from './pages/AuthPage';
import { CitizenDashboard } from './pages/CitizenDashboard';
import { AdminDashboard } from './pages/AdminDashboard';

function CivicRouter() {
  const { currentPath } = useCivic();
  const cleanPath = currentPath.split('#')[0] || '/';

  const renderPage = () => {
    if (cleanPath === '/' || cleanPath === '') {
      return <LandingPage />;
    }
    if (cleanPath.startsWith('/explore')) {
      return <ExplorePage />;
    }
    if (cleanPath.startsWith('/report')) {
      return <ReportIssuePage />;
    }
    if (cleanPath.startsWith('/issues/')) {
      const id = decodeURIComponent(cleanPath.slice('/issues/'.length));
      return <IssueDetailsPage issueId={id} />;
    }
    if (cleanPath.startsWith('/login')) {
      return <AuthPage />;
    }
    if (cleanPath.startsWith('/citizen')) {
      return <CitizenDashboard />;
    }
    if (cleanPath.startsWith('/admin')) {
      return <AdminDashboard />;
    }
    return <LandingPage />;
  };

  return (
    <div className="min-h-screen bg-[#0B0E0C] text-[#F2F5EF]">
      <CustomCursor />
      <Navbar />
      {renderPage()}
      <CivicAssistant />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CivicProvider>
        <CivicRouter />
      </CivicProvider>
    </AuthProvider>
  );
}
