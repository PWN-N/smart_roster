import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  Workflow,
  UserRoundCog,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  Settings,
  ChevronLeft,
  CalendarCheck,
  CalendarRange,
  Heart,
} from "lucide-react";

import "./Sidebar.css";

const navigationGroups = [
  {
    title: "OVERVIEW",
    items: [
      {
        label: "Dashboard",
        path: "/",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "ORGANIZATION",
    items: [
      {
        label: "Employees",
        path: "/employees",
        icon: Users,
      },
      {
        label: "Brands",
        path: "/brands",
        icon: Building2,
      },
      {
        label: "Processes",
        path: "/processes",
        icon: Workflow,
      },
      { label: "Pods", path: "/pods", icon: Users },
      {
        label: "Assignments",
        path: "/assignments",
        icon: UserRoundCog,
      },
    ],
  },
  {
    title: "SCHEDULING",
    items: [
      {
        label: "Roster",
        path: "/roster",
        icon: CalendarCheck,
      },
      {
        label: "Operating Calendar",
        path: "/operating-calendar",
        icon: CalendarDays,
      },
      {
        label: "Time Off",
        path: "/time-off",
        icon: CalendarOff,
      },
      { label: "Weekly Offs", path: "/weekly-offs", icon: CalendarRange },
      { label: "Comp Offs", path: "/comp-offs", icon: CalendarOff },
      {
        label: "Scheduling Rules",
        path: "/scheduling-rules",
        icon: ClipboardList,
      },
      { label: "Preferences", path: "/preferences", icon: Heart },
    ],
  },
];

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand-mark">
          <CalendarCheck size={22} />
        </div>

        <div className="brand-info">
          <h2>RosterFlow</h2>
          <span>Workforce Management</span>
        </div>

        <button className="sidebar-collapse" aria-label="Collapse sidebar">
          <ChevronLeft size={17} />
        </button>
      </div>

      <div className="sidebar-content">
        {navigationGroups.map((group) => (
          <div className="nav-group" key={group.title}>
            <p className="nav-group-title">{group.title}</p>

            <nav>
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    to={item.path}
                    key={item.path}
                    end={item.path === "/"}
                    className={({ isActive }) =>
                      `nav-item ${isActive ? "active" : ""}`
                    }
                  >
                    <Icon size={19} strokeWidth={1.8} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <NavLink to="/settings" className="nav-item">
          <Settings size={19} strokeWidth={1.8} />
          <span>Settings</span>
        </NavLink>

        <div className="workspace-card">
          <div className="workspace-avatar">SR</div>
          <div className="workspace-info">
            <strong>Smart Roster</strong>
            <span>Workspace</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
