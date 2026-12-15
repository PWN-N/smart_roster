import { useLocation } from "react-router-dom";
import Sidebar from "./components/layout/Sidebar";
import "./App.css";

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/employees": "Employees",
  "/brands": "Brands",
  "/processes": "Processes",
  "/assignments": "Assignments",
  "/roster": "Roster",
  "/operating-calendar": "Operating Calendar",
  "/time-off": "Time Off",
  "/scheduling-rules": "Scheduling Rules",
  "/settings": "Settings",
};

function App() {
  const location = useLocation();
  const currentPage = pageTitles[location.pathname] ?? "Page";

  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <header className="page-header">
          <div>
            <h1>{currentPage}</h1>
            <p>Manage your workforce and scheduling operations.</p>
          </div>
        </header>

        <section className="page-content">
          <h2>{currentPage}</h2>
          <p>This page will be developed in the next steps.</p>
        </section>
      </main>
    </div>
  );
}

export default App;