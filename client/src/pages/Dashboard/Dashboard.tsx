
import {
  Users,
  Building2,
  Workflow,
  CalendarCheck,
  CalendarClock,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  ArrowUpRight,
  ArrowRight,
} from "lucide-react";

import "./Dashboard.css";

const stats = [
  {
    title: "Total Employees",
    value: "32",
    subtitle: "28 active employees",
    icon: Users,
    trend: "+4 this month",
  },
  {
    title: "Active Brands",
    value: "12",
    subtitle: "Across all operational pods",
    icon: Building2,
    trend: "12 currently active",
  },
  {
    title: "Processes",
    value: "08",
    subtitle: "Configured operational processes",
    icon: Workflow,
    trend: "8 configured",
  },
  {
    title: "Roster Status",
    value: "85%",
    subtitle: "December roster completion",
    icon: CalendarCheck,
    trend: "Review in progress",
  },
];

const alerts = [
  {
    id: 1,
    title: "Pending leave requests",
    description: "3 leave requests need approval.",
    type: "warning",
    icon: CalendarClock,
    count: 3,
  },
  {
    id: 2,
    title: "Staffing shortage",
    description: "2 brand-process assignments have insufficient coverage.",
    type: "danger",
    icon: Users,
    count: 2,
  },
  {
    id: 3,
    title: "Scheduling conflicts",
    description: "1 employee has overlapping assignments.",
    type: "warning",
    icon: AlertTriangle,
    count: 1,
  },
];

const rosterProgress = [
  { label: "Generated", value: 85, color: "#e87932" },
  { label: "Approved", value: 65, color: "#3b9b75" },
  { label: "Pending review", value: 20, color: "#d9a441" },
];

function Dashboard() {
  return (
    <div className="dashboard">
      {/* Welcome section */}
      <div className="dashboard-welcome">
        <div>
          <h2>Welcome back, Admin!</h2>
          <p>Here's what's happening with your workforce today.</p>
        </div>

        <button className="dashboard-date">
          <CalendarCheck size={16} />
          December 2026
        </button>
      </div>

      {/* Statistics cards */}
      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article className="stat-card" key={stat.title}>
              <div className="stat-card-top">
                <div className="stat-icon">
                  <Icon size={20} />
                </div>

                <ArrowUpRight size={17} className="stat-arrow" />
              </div>

              <p className="stat-title">{stat.title}</p>
              <h3>{stat.value}</h3>
              <p className="stat-subtitle">{stat.subtitle}</p>

              <div className="stat-trend">{stat.trend}</div>
            </article>
          );
        })}
      </section>

      {/* Main dashboard content */}
      <section className="dashboard-grid">
        {/* Roster progress */}
        <article className="dashboard-panel roster-panel">
          <div className="panel-header">
            <div>
              <h3>Roster Overview</h3>
              <p>December 2026 scheduling progress</p>
            </div>

            <button className="icon-action" aria-label="View roster">
              <ArrowUpRight size={18} />
            </button>
          </div>

          <div className="roster-summary">
            <div>
              <span className="summary-label">Overall completion</span>
              <h2>85%</h2>
            </div>

            <span className="status-pill status-progress">
              In progress
            </span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: "85%" }}
            />
          </div>

          <div className="progress-details">
            {rosterProgress.map((item) => (
              <div className="progress-item" key={item.label}>
                <div className="progress-label">
                  <span>
                    <i style={{ background: item.color }} />
                    {item.label}
                  </span>
                  <strong>{item.value}%</strong>
                </div>

                <div className="progress-track small">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${item.value}%`,
                      background: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <button className="text-action">
            View roster
            <ArrowRight size={15} />
          </button>
        </article>

        {/* Scheduling alerts */}
        <article className="dashboard-panel alerts-panel">
          <div className="panel-header">
            <div>
              <h3>Scheduling Alerts</h3>
              <p>Issues requiring your attention</p>
            </div>

            <span className="alert-total">6 issues</span>
          </div>

          <div className="alerts-list">
            {alerts.map((alert) => {
              const Icon = alert.icon;

              return (
                <div className="alert-item" key={alert.id}>
                  <div className={`alert-icon ${alert.type}`}>
                    <Icon size={18} />
                  </div>

                  <div className="alert-content">
                    <h4>{alert.title}</h4>
                    <p>{alert.description}</p>
                  </div>

                  <span className="alert-count">{alert.count}</span>
                </div>
              );
            })}
          </div>

          <button className="text-action">
            View all alerts
            <ArrowRight size={15} />
          </button>
        </article>
      </section>

      {/* Roster activity */}
      <section className="dashboard-panel activity-panel">
        <div className="panel-header">
          <div>
            <h3>Roster Activity</h3>
            <p>Recent scheduling activity</p>
          </div>

          <button className="text-action">
            View all
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="activity-list">
          <div className="activity-item">
            <div className="activity-icon completed">
              <CheckCircle2 size={17} />
            </div>

            <div className="activity-content">
              <strong>Roster generated</strong>
              <p>December roster generated successfully.</p>
            </div>

            <span className="activity-time">Today, 10:30 AM</span>
          </div>

          <div className="activity-item">
            <div className="activity-icon pending">
              <Clock3 size={17} />
            </div>

            <div className="activity-content">
              <strong>Leave request submitted</strong>
              <p>A new leave request is awaiting approval.</p>
            </div>

            <span className="activity-time">Today, 9:15 AM</span>
          </div>

          <div className="activity-item">
            <div className="activity-icon completed">
              <Users size={17} />
            </div>

            <div className="activity-content">
              <strong>Employee assignment updated</strong>
              <p>An employee's process assignment was updated.</p>
            </div>

            <span className="activity-time">Yesterday</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
