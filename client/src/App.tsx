
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Home, ChevronRight } from "lucide-react";

import Sidebar from "./components/layout/Sidebar";
import SearchBar from "./components/layout/SearchBar";
import Notifications from "./components/layout/Notifications";
import UserProfile from "./components/layout/UserProfile";
import Dashboard from "./pages/Dashboard/Dashboard";
import ResourcePage from "./pages/ResourcePage";
import RosterPage from "./pages/RosterPage";
import AuthPage from "./pages/auth/AuthPage";
import { useAuth } from "./auth/AuthContext";
import { useEffect, useState } from "react";
import { getData, apiError, http } from "./api/http";

import "./App.css";

interface PageInfo {
  title: string;
  section: string;
  description: string;
}

const pageInfo: Record<string, PageInfo> = {
  "/": {
    title: "Dashboard",
    section: "Overview",
    description: "Monitor your workforce and scheduling operations.",
  },

  "/employees": {
    title: "Employees",
    section: "Organization",
    description: "Manage your workforce and employee information.",
  },

  "/brands": {
    title: "Brands",
    section: "Organization",
    description: "Manage brands across your organization.",
  },

  "/processes": {
    title: "Processes",
    section: "Organization",
    description: "Manage operational processes.",
  },

  "/pods": { title: "Pods", section: "Organization", description: "Manage teams, leads and employee membership." },

  "/assignments": {
    title: "Assignments",
    section: "Organization",
    description: "Manage employee brand and process assignments.",
  },

  "/roster": {
    title: "Roster",
    section: "Scheduling",
    description: "View and manage employee schedules.",
  },

  "/operating-calendar": {
    title: "Operating Calendar",
    section: "Scheduling",
    description: "Configure operating days and holidays.",
  },

  "/time-off": {
    title: "Time Off",
    section: "Scheduling",
    description: "Manage employee leave and availability.",
  },

  "/weekly-offs": { title: "Weekly Offs", section: "Scheduling", description: "Manage recurring employee days off." },
  "/comp-offs": { title: "Comp Offs", section: "Scheduling", description: "Manage earned and used compensatory time off." },
  "/preferences": { title: "Employee Preferences", section: "Scheduling", description: "Manage employee scheduling preferences." },

  "/scheduling-rules": {
    title: "Scheduling Rules",
    section: "Scheduling",
    description: "Configure roster generation requirements.",
  },

  "/settings": {
    title: "Settings",
    section: "Workspace",
    description: "Manage your workspace preferences.",
  },
};

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();
  if (loading) return <div className="auth-loading">Checking your session…</div>;
  if (location.pathname === "/login" || location.pathname === "/register") return <AuthPage register={location.pathname === "/register"} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== "ADMIN") return <PersonalHome user={user} onLogout={async () => { await logout(); navigate("/login", { replace: true }); }} />;

  const matchedPath = location.pathname.startsWith("/roster/") ? "/roster" : location.pathname;
  const currentPage: PageInfo = pageInfo[matchedPath] ?? {
    title: "Page Not Found",
    section: "Workspace",
    description: "The requested page could not be found.",
  };

  return (
    <div className="app-layout">

      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Application Content */}
      <main className="main-content">

        {/* Page Header */}
        <header className="page-header">

          {/* Breadcrumb Navigation */}
          <div className="breadcrumb">
            <Home size={15} />

            <span>Workspace</span>

            <ChevronRight size={14} />

            <span>{currentPage.section}</span>

            <ChevronRight size={14} />

            <span className="breadcrumb-current">
              {currentPage.title}
            </span>
          </div>

          {/* Page Title, Search, Notifications and Profile */}
          <div className="page-header-top">

            <div className="page-heading">
              <h1>{currentPage.title}</h1>
              <p>{currentPage.description}</p>
            </div>

            <div className="header-actions">
              <SearchBar />
              <Notifications />
              <UserProfile name={user.name} email={user.email} role="Administrator" onLogout={async () => { await logout(); navigate("/login", { replace: true }); }} />
            </div>

          </div>
        </header>

        {/* Page Content */}
        <div className="app-page-content">

          {location.pathname === "/" ? <Dashboard /> : matchedPath === "/roster" ? <RosterPage /> : pageInfo[matchedPath] && matchedPath !== "/settings" ? <ResourcePage path={matchedPath} /> : <section className="page-content"><h2>{currentPage.title}</h2><p>Workspace settings are not connected to a backend endpoint yet.</p></section>}

        </div>

      </main>
    </div>
  );
}

function PersonalHome({ user, onLogout }: { user: { name: string; email: string }; onLogout: () => void }) {
  const [schedule, setSchedule] = useState<{ entries: { id: string; date: string; assignment: { brand: { name: string }; process: { name: string } } }[]; leaves: { id: string; leaveType: string; status: string; startDate: string; endDate: string }[] } | null>(null);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState(""); const [endDate, setEndDate] = useState(""); const [leaveType, setLeaveType] = useState("CASUAL");
  const load = async () => { try { const result = await getData<typeof schedule>("/my/schedule"); setSchedule(result.data); } catch (e) { setError(apiError(e)); } };
  useEffect(() => { void load(); }, []);
  async function requestLeave(event: React.FormEvent) { event.preventDefault(); setError(""); try { await http.post("/my/leaves", { leaveType, startDate, endDate }); setStartDate(""); setEndDate(""); await load(); } catch (e) { setError(apiError(e)); } }
  return <main className="auth-screen"><section className="auth-card" style={{ width: "min(100%, 760px)" }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><div><h1>Hello, {user.name}</h1><p>{user.email} · Personal schedule</p></div><button className="auth-submit" style={{ padding: "10px 16px" }} onClick={onLogout}>Sign out</button></div>{error && <div className="auth-error">{error}</div>}{schedule ? <><h2>Published shifts</h2>{schedule.entries.length ? schedule.entries.map(e => <p key={e.id}>{e.date.slice(0,10)} · {e.assignment.brand.name} / {e.assignment.process.name}</p>) : <p>No published shifts yet.</p>}<h2>Leave requests</h2>{schedule.leaves.map(l => <p key={l.id}>{l.leaveType} · {l.startDate.slice(0,10)} to {l.endDate.slice(0,10)} · {l.status}</p>)}<form onSubmit={requestLeave} className="auth-form"><h3>Request time off</h3><label>Type<select value={leaveType} onChange={e => setLeaveType(e.target.value)}>{["CASUAL","SICK","EARNED","UNPAID","OTHER"].map(x => <option key={x}>{x}</option>)}</select></label><label>Start date<input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required /></label><label>End date<input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required /></label><button className="auth-submit">Submit request</button></form></> : !error && <p>Loading your schedule…</p>}</section></main>;
}

export default App;
