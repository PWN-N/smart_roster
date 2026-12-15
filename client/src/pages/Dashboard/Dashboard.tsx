import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle, ArrowRight, ArrowUpRight, Building2, CalendarCheck,
  CalendarClock, Clock3, RefreshCw, Users, Workflow,
} from "lucide-react";
import { apiError, getData } from "../../api/http";
import { rosterApi, type RosterConflict, type RosterDetail, type RosterSummary } from "../../api/roster.api";
import "./Dashboard.css";

type EmployeeRecord = { id: string; status: "ACTIVE" | "INACTIVE" };
type BrandRecord = { id: string; isActive: boolean };
type ProcessRecord = { id: string; isActive: boolean };
type PodRecord = { id: string };
type AssignmentRecord = { id: string; isActive: boolean };
type LeaveRecord = { id: string; employeeId: string; leaveType: string; status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED"; startDate: string; endDate: string; createdAt: string; employee?: { firstName: string; lastName: string } };
type CompOffRecord = { id: string; status: "AVAILABLE" | "USED" | "EXPIRED"; expiryDate: string | null };
type DashboardRoster = RosterSummary & { createdAt?: string };
type DashboardConflict = RosterConflict & { createdAt?: string; employee?: { firstName: string; lastName: string } | null };
type DataState = {
  employees?: EmployeeRecord[];
  brands?: BrandRecord[];
  processes?: ProcessRecord[];
  pods?: PodRecord[];
  assignments?: AssignmentRecord[];
  rosters?: DashboardRoster[];
  currentRoster?: RosterDetail | null;
  leaves?: LeaveRecord[];
  compOffs?: CompOffRecord[];
  conflicts?: DashboardConflict[];
  errors: Record<string, string>;
};

type StatCardProps = { title: string; value: string | number | null; subtitle: string; icon: typeof Users };
function StatCard({ title, value, subtitle, icon: Icon }: StatCardProps) {
  return <article className="stat-card"><div className="stat-card-top"><div className="stat-icon"><Icon size={20} /></div><ArrowUpRight size={17} className="stat-arrow" /></div><p className="stat-title">{title}</p><h3>{value ?? "—"}</h3><p className="stat-subtitle">{subtitle}</p></article>;
}

const today = new Date();
const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);
const dateLabel = (value: string | null | undefined) => value ? new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—";
const fullName = (leave: LeaveRecord) => leave.employee ? `${leave.employee.firstName} ${leave.employee.lastName}` : `Employee ${leave.employeeId}`;
const monthLabel = today.toLocaleDateString(undefined, { month: "long", year: "numeric" });

function Dashboard() {
  const [data, setData] = useState<DataState>({ errors: {} });
  const [loading, setLoading] = useState(true);
  const [refreshedAt, setRefreshedAt] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const next: DataState = { errors: {} };
    const results = await Promise.allSettled([
      getData<EmployeeRecord[]>("/employees"),
      getData<BrandRecord[]>("/brands"),
      getData<ProcessRecord[]>("/processes"),
      getData<PodRecord[]>("/pods"),
      getData<AssignmentRecord[]>("/assignments"),
      rosterApi.list({ page: 1, pageSize: 100 }),
      getData<LeaveRecord[]>("/leaves"),
      getData<CompOffRecord[]>("/comp-offs"),
    ]);

    const keys = ["employees", "brands", "processes", "pods", "assignments", "rosters", "leaves", "compOffs"] as const;
    const [employees, brands, processes, pods, assignments, firstRosterPage, leaves, compOffs] = results;
    const assignResult = <T,>(key: typeof keys[number], result: PromiseSettledResult<{ data: T }>) => {
      if (result.status === "fulfilled") Object.assign(next, { [key]: result.value.data });
      else next.errors[key] = apiError(result.reason);
    };
    assignResult("employees", employees);
    assignResult("brands", brands);
    assignResult("processes", processes);
    assignResult("pods", pods);
    assignResult("assignments", assignments);
    assignResult("leaves", leaves);
    assignResult("compOffs", compOffs);

    if (firstRosterPage.status === "rejected") {
      next.errors.rosters = apiError(firstRosterPage.reason);
      next.errors.conflicts = apiError(firstRosterPage.reason);
    } else {
      const rosterRows: DashboardRoster[] = [...firstRosterPage.value.data];
      const rosterCount = firstRosterPage.value.count ?? rosterRows.length;
      try {
        for (let page = 2; rosterRows.length < rosterCount; page += 1) {
          const response = await rosterApi.list({ page, pageSize: 100 });
          if (response.data.length === 0) throw new Error("Roster pagination ended before all records were retrieved");
          rosterRows.push(...response.data);
        }
        next.rosters = rosterRows;
        const latestByMonth = new Map<string, DashboardRoster>();
        for (const roster of rosterRows) {
          const monthKey = `${roster.year}-${roster.month}`;
          const previous = latestByMonth.get(monthKey);
          if (!previous || roster.version > previous.version) latestByMonth.set(monthKey, roster);
        }
        const currentRosterSummary = latestByMonth.get(`${today.getFullYear()}-${today.getMonth() + 1}`) ?? null;
        if (currentRosterSummary) {
          try {
            const detail = await rosterApi.get(currentRosterSummary.id);
            next.currentRoster = detail.data;
          } catch (error) {
            next.errors.currentRoster = apiError(error);
          }
        } else next.currentRoster = null;

        if (next.errors.currentRoster) {
          next.errors.conflicts = next.errors.currentRoster;
        } else {
          const currentRosterId = currentRosterSummary?.id;
          const summaries = [...latestByMonth.values()].filter((roster) => roster.id !== currentRosterId);
          const conflictResults: PromiseSettledResult<{ data: DashboardConflict[] }>[] = [];
          for (let offset = 0; offset < summaries.length; offset += 8) {
            const batch = await Promise.allSettled(summaries.slice(offset, offset + 8).map((roster) => rosterApi.conflicts(roster.id)));
            conflictResults.push(...batch);
          }
          const failedConflict = conflictResults.find((result) => result.status === "rejected");
          if (failedConflict?.status === "rejected") next.errors.conflicts = apiError(failedConflict.reason);
          else {
            const historicalConflicts = conflictResults.flatMap((result) => result.status === "fulfilled" ? result.value.data : []);
            const currentConflicts = (next.currentRoster?.conflicts ?? []) as DashboardConflict[];
            next.conflicts = [...currentConflicts, ...historicalConflicts];
          }
        }
      } catch (error) {
        next.errors.rosters = apiError(error);
        next.errors.conflicts = apiError(error);
      }
    }
    setData(next);
    setRefreshedAt(new Date());
    setLoading(false);
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const currentMonthLeaves = useMemo(() => (data.leaves ?? []).filter((leave) => leave.status === "APPROVED" && new Date(leave.startDate) <= monthEnd && new Date(leave.endDate) >= monthStart), [data.leaves]);
  const upcomingLeaves = useMemo(() => (data.leaves ?? []).filter((leave) => leave.status === "APPROVED" && new Date(leave.endDate) >= today).sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 5), [data.leaves]);
  const pendingLeaves = useMemo(() => (data.leaves ?? []).filter((leave) => leave.status === "PENDING").sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.leaves]);
  const availableCompOffs = useMemo(() => (data.compOffs ?? []).filter((item) => item.status === "AVAILABLE" && (!item.expiryDate || new Date(item.expiryDate) >= startOfToday)).length, [data.compOffs]);
  const unresolvedConflicts = useMemo(() => (data.conflicts ?? []).filter((conflict) => !conflict.isResolved), [data.conflicts]);
  const conflictCounts = useMemo(() => ({ ERROR: unresolvedConflicts.filter((item) => item.severity === "ERROR").length, WARNING: unresolvedConflicts.filter((item) => item.severity === "WARNING").length, INFO: unresolvedConflicts.filter((item) => item.severity === "INFO").length }), [unresolvedConflicts]);
  const latestActivities = useMemo(() => {
    const items: { id: string; date: string; title: string; description: string; href: string; icon: typeof CalendarCheck; tone: string }[] = [];
    for (const roster of data.rosters ?? []) {
      if (roster.generatedAt) items.push({ id: `${roster.id}-generated`, date: roster.generatedAt, title: "Roster generated", description: `${monthName(roster.month)} ${roster.year} · version ${roster.version}`, href: `/roster/${roster.id}`, icon: CalendarCheck, tone: "completed" });
      if (roster.publishedAt) items.push({ id: `${roster.id}-published`, date: roster.publishedAt, title: "Roster published", description: `${monthName(roster.month)} ${roster.year} · version ${roster.version}`, href: `/roster/${roster.id}`, icon: CalendarCheck, tone: "completed" });
    }
    for (const leave of data.leaves ?? []) items.push({ id: leave.id, date: leave.createdAt, title: "Leave request", description: `${fullName(leave)} · ${leave.status.toLowerCase()} · ${leave.leaveType}`, href: "/time-off", icon: CalendarClock, tone: leave.status === "PENDING" ? "pending" : "completed" });
    for (const conflict of data.conflicts ?? []) if (conflict.createdAt) items.push({ id: conflict.id, date: conflict.createdAt, title: `Roster conflict · ${conflict.severity}`, description: conflict.message, href: `/roster/${conflict.rosterId}`, icon: AlertTriangle, tone: conflict.severity === "ERROR" ? "danger" : "pending" });
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  }, [data.rosters, data.leaves, data.conflicts]);

  const currentRoster = data.currentRoster;
  const conflictTargetId = unresolvedConflicts[0]?.rosterId ?? currentRoster?.id;
  const scheduledEntryCount = currentRoster?.entries.filter((entry) => entry.status === "SCHEDULED").length;
  const unresolvedCurrentConflicts = currentRoster?.conflicts.filter((conflict) => !conflict.isResolved).length;
  return <div className="dashboard">
    <div className="dashboard-welcome"><div><h2>Workforce overview</h2><p>Live operational data for {monthLabel}.</p></div><div className="dashboard-controls"><span>{refreshedAt ? `Updated ${refreshedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""}</span><button className="dashboard-date" onClick={() => void refresh()} disabled={loading}><RefreshCw size={15} className={loading ? "spin" : ""}/> Refresh</button></div></div>

    {Object.entries(data.errors).map(([key, message]) => <div className="dashboard-error" key={key}><strong>{key === "conflicts" ? "Conflict data unavailable" : `${key[0]?.toUpperCase()}${key.slice(1)} data unavailable`}</strong><span>{message}</span></div>)}

    <section className="stats-grid">
      {loading && Object.keys(data).length === 1 ? Array.from({ length: 7 }, (_, i) => <div className="stat-card skeleton-card" key={i}><i/><i/><i/></div>) : <>
        <StatCard title="Employees" value={data.employees?.length ?? null} subtitle={data.employees ? `${data.employees.filter((employee) => employee.status === "ACTIVE").length} active` : "Employee data unavailable"} icon={Users}/>
        <StatCard title="Brands" value={data.brands?.length ?? null} subtitle={data.brands ? `${data.brands.filter((brand) => brand.isActive).length} active` : "Brand data unavailable"} icon={Building2}/>
        <StatCard title="Processes" value={data.processes?.length ?? null} subtitle={data.processes ? `${data.processes.filter((process) => process.isActive).length} active` : "Process data unavailable"} icon={Workflow}/>
        <StatCard title="Pods" value={data.pods?.length ?? null} subtitle={data.pods ? "Operational teams" : "Pod data unavailable"} icon={Users}/>
        <StatCard title="Active assignments" value={data.assignments ? data.assignments.filter((assignment) => assignment.isActive).length : null} subtitle={data.assignments ? `${data.assignments.length} total assignments` : "Assignment data unavailable"} icon={CalendarCheck}/>
      </>}
    </section>

    <section className="dashboard-grid">
      <article className="dashboard-panel roster-panel"><div className="panel-header"><div><h3>Roster Overview</h3><p>{monthLabel}</p></div>{currentRoster && <Link className="icon-action" to={`/roster/${currentRoster.id}`} aria-label="View current roster"><ArrowUpRight size={18}/></Link>}</div>
        {loading && !data.rosters ? <div className="panel-skeleton"><i/><i/><i/></div> : data.errors.rosters || data.errors.currentRoster ? <div className="dashboard-empty">Roster data could not be loaded.</div> : !currentRoster ? <><div className="dashboard-empty">No roster exists for this month yet.<Link to="/roster">Open roster management <ArrowRight size={14}/></Link></div><div className="roster-metrics"><div><strong>{data.rosters?.filter((roster) => roster.status === "PUBLISHED").length ?? 0}</strong><span>Published rosters</span></div></div></> : <>
          <div className="roster-summary"><div><span className="summary-label">Roster status</span><h2>{currentRoster.status}</h2></div><span className={`status-pill status-${currentRoster.status.toLowerCase()}`}>Version {currentRoster.version}</span></div>
          <div className="roster-metrics"><div><strong>{scheduledEntryCount ?? "—"}</strong><span>Scheduled entries</span></div><div><strong>{unresolvedCurrentConflicts ?? "—"}</strong><span>Unresolved conflicts</span></div><div><strong>{data.rosters?.filter((roster) => roster.status === "PUBLISHED").length ?? 0}</strong><span>Published rosters</span></div></div>
          <Link className="text-action" to={`/roster/${currentRoster.id}`}>View roster details <ArrowRight size={15}/></Link>
        </>}
      </article>

      <article className="dashboard-panel timeoff-panel"><div className="panel-header"><div><h3>Time-off Overview</h3><p>Requests and current-month availability</p></div><Link className="icon-action" to="/time-off" aria-label="View leave requests"><ArrowUpRight size={18}/></Link></div>
        {data.errors.leaves ? <div className="dashboard-empty">Leave data unavailable.</div> : !data.leaves ? <div className="panel-skeleton"><i/><i/><i/></div> : <><div className="timeoff-stats"><div><strong>{pendingLeaves.length}</strong><span>Pending requests</span></div><div><strong>{currentMonthLeaves.length}</strong><span>Approved this month</span></div><div><strong>{data.compOffs ? availableCompOffs : "—"}</strong><span>Available comp-offs</span></div></div><h4 className="subsection-title">Upcoming approved leave</h4>{upcomingLeaves.length ? <div className="dashboard-list">{upcomingLeaves.map((leave) => <div className="dashboard-list-row" key={leave.id}><div><strong>{fullName(leave)}</strong><span>{leave.leaveType}</span></div><time>{dateLabel(leave.startDate)} – {dateLabel(leave.endDate)}</time></div>)}</div> : <div className="compact-empty">No upcoming approved leave.</div>}<Link className="text-action" to="/time-off">Manage leave requests <ArrowRight size={15}/></Link></>}
      </article>
    </section>

    <section className="dashboard-grid lower-grid">
      <article className="dashboard-panel conflicts-panel"><div className="panel-header"><div><h3>Unresolved Conflicts</h3><p>Latest roster version for each month</p></div>{currentRoster && <Link className="text-action" to={`/roster/${currentRoster.id}`}>Open roster <ArrowRight size={14}/></Link>}</div>
        {data.errors.conflicts ? <div className="dashboard-empty">Conflict totals are unavailable.</div> : !data.conflicts ? <div className="panel-skeleton"><i/><i/><i/></div> : <><div className="conflict-counts"><Link to={conflictTargetId ? `/roster/${conflictTargetId}` : "/roster"} className="conflict-count error"><AlertTriangle size={16}/><strong>{conflictCounts.ERROR}</strong><span>ERROR</span></Link><Link to={conflictTargetId ? `/roster/${conflictTargetId}` : "/roster"} className="conflict-count warning"><AlertTriangle size={16}/><strong>{conflictCounts.WARNING}</strong><span>WARNING</span></Link><Link to={conflictTargetId ? `/roster/${conflictTargetId}` : "/roster"} className="conflict-count info"><CalendarCheck size={16}/><strong>{conflictCounts.INFO}</strong><span>INFO</span></Link></div><div className="conflict-recent">{unresolvedConflicts.slice(0, 3).map((conflict) => <Link to={`/roster/${conflict.rosterId}`} className="conflict-preview" key={conflict.id}><span className={`severity-dot ${conflict.severity.toLowerCase()}`}/><span><strong>{conflict.code}</strong><small>{conflict.message}</small></span><ArrowRight size={14}/></Link>)}</div>{unresolvedConflicts.length === 0 && <div className="compact-empty">No unresolved conflicts across the latest monthly roster versions.</div>}</>}
      </article>

      <article className="dashboard-panel alerts-panel"><div className="panel-header"><div><h3>Leave Requests</h3><p>Most recent requests from employees</p></div><span className="alert-total">{data.leaves ? data.leaves.length : "—"} records</span></div>{data.errors.leaves ? <div className="dashboard-empty">Recent leave requests unavailable.</div> : !data.leaves ? <div className="panel-skeleton"><i/><i/><i/></div> : pendingLeaves.slice(0, 4).length ? <div className="alerts-list">{pendingLeaves.slice(0, 4).map((leave) => <div className="alert-item" key={leave.id}><div className="alert-icon warning"><Clock3 size={17}/></div><div className="alert-content"><h4>{fullName(leave)}</h4><p>{leave.leaveType} · {dateLabel(leave.startDate)} – {dateLabel(leave.endDate)}</p></div><span className="leave-status">Pending</span></div>)}</div> : <div className="dashboard-empty">No pending leave requests.</div>}<Link className="text-action" to="/time-off">View time off <ArrowRight size={15}/></Link></article>
    </section>

    <section className="dashboard-panel activity-panel"><div className="panel-header"><div><h3>Recent Activity</h3><p>Roster, leave, and conflict records from the backend</p></div><span className="activity-refreshed">{refreshedAt ? "Live" : ""}</span></div>{loading && latestActivities.length === 0 ? <div className="panel-skeleton"><i/><i/><i/></div> : latestActivities.length ? <div className="activity-list">{latestActivities.map((activity) => { const Icon = activity.icon; return <Link className="activity-item" to={activity.href} key={activity.id}><div className={`activity-icon ${activity.tone}`}><Icon size={17}/></div><div className="activity-content"><strong>{activity.title}</strong><p>{activity.description}</p></div><time className="activity-time">{dateLabel(activity.date)}</time></Link>; })}</div> : <div className="dashboard-empty">No recent roster, leave, or conflict activity is available.</div>}</section>
  </div>;
}

function monthName(month: number) { return new Date(2020, month - 1, 1).toLocaleDateString(undefined, { month: "long" }); }

export default Dashboard;
