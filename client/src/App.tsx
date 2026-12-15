
import { useLocation } from "react-router-dom";
import { Home, ChevronRight } from "lucide-react";

import Sidebar from "./components/layout/Sidebar";
import SearchBar from "./components/layout/SearchBar";
import Notifications from "./components/layout/Notifications";
import UserProfile from "./components/layout/UserProfile";
import Dashboard from "./pages/Dashboard/Dashboard";
import ResourcePage from "./pages/ResourcePage";
import RosterPage from "./pages/RosterPage";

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
              <UserProfile />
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

export default App;
