
import { useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import Sidebar from "./components/layout/Sidebar";
import SearchBar from "./components/layout/SearchBar";
import Notifications from "./components/layout/Notifications";
import UserProfile from "./components/layout/UserProfile";
import "./App.css";

const pageInfo: Record<
  string,
  { title: string; section: string; description: string }
> = {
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

  const currentPage = pageInfo[location.pathname] ?? {
    title: "Page Not Found",
    section: "Workspace",
    description: "The requested page could not be found.",
  };

  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <header className="page-header">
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

          <div className="page-header-top">
            <div>
              <h1>{currentPage.title}</h1>
              <p>{currentPage.description}</p>
            </div>

            <SearchBar />
          </div>

          <h1>{currentPage.title}</h1>

          <p>{currentPage.description}</p>
        </header>

        <section className="page-content">
          <h2>{currentPage.title}</h2>
          <p>This page will be developed in the next steps.</p>
        </section>
      </main>
    </div>
  );
}

export default App;
