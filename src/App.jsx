import { useState } from 'react';
import Sidebar from './components/Layout/Sidebar';
import TopNav from './components/Layout/TopNav';
import Dashboard from './components/Screens/Dashboard';
import ComplianceMonitor from './components/Screens/ComplianceMonitor';
import FRTracker from './components/Screens/FRTracker';
import GSTRFiling from './components/Screens/GSTRFiling';
import Reports from './components/Screens/Reports';
import Chatbot from './components/Screens/Chatbot';
import AlertDemo from './components/Screens/AlertDemo';
import AgentSkills from './components/Screens/AgentSkills';
import AgentBlueprint from './components/Screens/AgentBlueprint';

const LoadingSkeleton = () => (
  <div className="animate-pulse space-y-4 p-6">
    <div className="h-7 bg-slate-200 rounded-lg w-48" />
    <div className="grid grid-cols-4 gap-4">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="h-28 bg-slate-200 rounded-xl" />
      ))}
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div className="h-64 bg-slate-200 rounded-xl" />
      <div className="h-64 bg-slate-200 rounded-xl" />
    </div>
    <div className="h-72 bg-slate-200 rounded-xl" />
  </div>
);

const screens = {
  dashboard:  Dashboard,
  compliance: ComplianceMonitor,
  frtracker:  FRTracker,
  gstr:       GSTRFiling,
  reports:    Reports,
  chatbot:     Chatbot,
  alerts:      AlertDemo,
  agentskills:   AgentSkills,
  agentblueprint: AgentBlueprint,
};

export default function App() {
  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [prevScreen, setPrevScreen] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const navigate = (screen) => {
    if (screen === activeScreen) return;
    setLoading(true);
    setPrevScreen(activeScreen);
    setTimeout(() => {
      setActiveScreen(screen);
      setLoading(false);
    }, 350);
  };

  const Screen = screens[activeScreen] || Dashboard;

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar
        activeScreen={activeScreen}
        navigate={navigate}
        open={sidebarOpen}
        setOpen={setSidebarOpen}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNav
          notifOpen={notifOpen}
          setNotifOpen={setNotifOpen}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />

        <main
          className="flex-1 overflow-auto bg-slate-50"
          onClick={() => notifOpen && setNotifOpen(false)}
        >
          {loading ? (
            <LoadingSkeleton />
          ) : (
            <div key={activeScreen} className="screen-enter">
              <Screen navigate={navigate} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
