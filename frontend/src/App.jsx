import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, NavLink, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, Check, CheckCircle2, ChevronDown,
  CircleHelp, Clock3, ExternalLink, FileSearch, Filter, LayoutDashboard, LockKeyhole, LogOut,
  Mail, Menu, MessageSquareText, MoreHorizontal, Search, Shield, ShieldAlert, ShieldCheck,
  Smartphone, Sparkles, Trash2, TrendingUp, UserRound, Users, X, Zap,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { api, getErrorMessage, isRisky, normalizeScan } from "./api.js";
import "./admin.css";

const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setUser(data.user || data);
    } catch {
      setUser(null);
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => { refreshUser(); }, [refreshUser]);
  const value = useMemo(() => ({ user, setUser, ready, refreshUser }), [user, ready, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const navItems = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/scan", label: "New analysis", icon: FileSearch },
  { to: "/history", label: "Scan history", icon: Clock3 },
  { to: "/learn", label: "Awareness center", icon: BookOpen },
];

function App() {
  return <AuthProvider><Routes>
    <Route element={<PublicLayout />}><Route path="/login" element={<AuthPage mode="login" />} /><Route path="/register" element={<AuthPage mode="register" />} /><Route path="/forgot-password" element={<AuthPage mode="forgot" />} /><Route path="/reset-password" element={<AuthPage mode="reset" />} /><Route path="/verify-email" element={<AuthPage mode="verify" />} /></Route>
    <Route element={<Protected />}><Route element={<Shell />}><Route index element={<Dashboard />} /><Route path="/scan" element={<Scanner />} /><Route path="/history" element={<History />} /><Route path="/history/:id" element={<ScanDetails />} /><Route path="/learn" element={<Learn />} /><Route path="/quiz" element={<Quiz />} /><Route path="/profile" element={<Profile />} /><Route path="/admin" element={<Admin />} /></Route></Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></AuthProvider>;
}

function Protected() {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <div className="loading-screen"><div className="brand-mark"><ShieldCheck size={23} /></div><p>Securing your session…</p></div>;
  return user ? <Outlet /> : <Navigate to="/login" state={{ from: location }} replace />;
}

function PublicLayout() {
  return <div className="auth-page"><div className="auth-visual"><Link to="/login" className="brand"><span className="brand-mark"><ShieldCheck size={21} /></span>phishguard</Link><div className="auth-message"><div className="eyebrow"><span className="pulse-dot" /> YOUR EVERYDAY SECURITY SIDEKICK</div><h1>Pause. Check.<br /><span>Stay protected.</span></h1><p>Build safer habits with practical tools that help you spot suspicious links and messages.</p><div className="visual-shield"><ShieldCheck size={112} strokeWidth={1.15} /><span className="shield-spark"><Sparkles size={26} /></span></div><div className="trust-line"><CheckCircle2 size={17} /> Clear signals. Informed decisions.</div></div></div><div className="auth-form-side"><Outlet /></div></div>;
}

function Shell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const logout = async () => { try { await api.post("/auth/logout"); } catch { /* Local session is still cleared. */ } setUser(null); navigate("/login"); };
  const initials = (user?.name || user?.email || "U").split(/\s|@/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <div className="app-shell">
    {mobileOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <Link to="/" className="brand"><span className="brand-mark"><ShieldCheck size={21} /></span><span>phishguard</span></Link>
      <div className="side-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">{navItems.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><Icon size={18} /><span>{label}</span>{label === "New analysis" && <span className="nav-plus">+</span>}</NavLink>)}</nav>
      <div className="side-label learn-label">ACCOUNT</div>
      <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><UserRound size={18} /><span>My profile</span></NavLink>
      {user?.role === "admin" && <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><Users size={18} /><span>Admin</span></NavLink>}
      <div className="sidebar-bottom"><div className="sidebar-tip"><div className="tip-icon"><Shield size={17} /></div><strong>Stay one step ahead</strong><p>When in doubt, don't click. Verify through a trusted channel.</p><Link to="/learn">Explore safety tips <ArrowRight size={14} /></Link></div><div className="sidebar-foot">© 2025 PhishGuard <span>•</span> v1.0</div></div>
    </aside>
    <main className="main-area"><header className="topbar"><button className="icon-btn menu-toggle" aria-label="Open menu" onClick={() => setMobileOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{pageLabel(useLocation().pathname)}</strong></div><div className="top-actions"><span className="top-status"><span className="status-dot" /> Protection active</span><div className="user-menu-wrap"><button className="user-button" aria-expanded={userMenu} onClick={() => setUserMenu(!userMenu)}><span className="avatar">{initials}</span><span className="user-button-name">{user?.name || user?.email?.split("@")[0]}</span><ChevronDown size={15} /></button>{userMenu && <div className="user-dropdown"><Link to="/profile" onClick={() => setUserMenu(false)}><UserRound size={16} /> Profile</Link><button onClick={logout}><LogOut size={16} /> Sign out</button></div>}</div></div></header><div className="page-content"><Outlet /></div></main>
  </div>;
}

function pageLabel(path) {
  if (path === "/") return "Overview";
  if (path.startsWith("/history/")) return "Scan details";
  return ({ "/scan": "New analysis", "/history": "Scan history", "/learn": "Awareness center", "/quiz": "Security quiz", "/profile": "My profile", "/admin": "Admin overview" })[path] || "Workspace";
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

function useRemote(url, initial = null) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async (config) => {
    setLoading(true); setError("");
    try { const response = await api.get(url, config); setData(response.data); return response.data; }
    catch (e) { setError(getErrorMessage(e)); return null; }
    finally { setLoading(false); }
  }, [url]);
  useEffect(() => { load(); }, [load]);
  return { data, setData, loading, error, reload: load };
}

function Notice({ children, variant = "error", onClose }) {
  if (!children) return null;
  return <div className={`notice notice-${variant}`} role={variant === "error" ? "alert" : "status"}>{variant === "error" ? <ShieldAlert size={17} /> : <CheckCircle2 size={17} />}<span>{children}</span>{onClose && <button aria-label="Dismiss message" onClick={onClose}><X size={15} /></button>}</div>;
}
function Loading({ label = "Loading…" }) { return <div className="loading-inline"><span className="spinner" />{label}</div>; }
function EmptyState({ icon: Icon = FileSearch, title, message, action }) { return <div className="empty-state"><div className="empty-icon"><Icon size={24} /></div><h3>{title}</h3><p>{message}</p>{action}</div>; }
function RiskPill({ verdict }) { const risky = isRisky(verdict); return <span className={`risk-pill ${risky ? "risk-high" : /safe|clean|low/i.test(verdict) ? "risk-low" : "risk-medium"}`}><span />{verdict}</span>; }
function formatDate(value) { if (!value) return "Just now"; const date = new Date(value); return Number.isNaN(date.getTime()) ? value : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" }); }
function scanTime(scan) { return scan.createdAt || scan.timestamp || scan.scannedAt; }
function scanList(payload) { return Array.isArray(payload) ? payload : payload?.scans || payload?.items || []; }
function percentage(value, total) { return total ? Math.round((value / total) * 100) : 0; }

function Dashboard() {
  const { data, loading, error } = useRemote("/user/dashboard");
  const stats = data?.stats || data?.summary || data || {};
  const scans = scanList(data?.recentScans || data?.recent || data?.scans).slice(0, 5).map(normalizeScan);
  const chart = data?.weeklyActivity || data?.chartData || data?.activity || [];
  const total = Number(stats.totalScans ?? stats.scansTotal ?? 0);
  const safe = Number(stats.safeScans ?? stats.safe ?? data?.scansByCategory?.safe ?? 0);
  const suspicious = Number(stats.suspiciousScans ?? data?.scansByCategory?.suspicious ?? 0);
  const highRisk = Number(stats.highRiskScans ?? stats.phishingScans ?? data?.scansByCategory?.phishing ?? 0);
  const threats = suspicious + highRisk;
  const awarenessScore = stats.awarenessScore ?? stats.quizScore ?? data?.quizzes?.averageScore ?? 0;
  return <><PageHeading eyebrow="YOUR SECURITY AT A GLANCE" title="Good to see you." description="A clearer picture of your security activity starts here." action={<Link className="button button-primary" to="/scan"><Zap size={16} /> Run an analysis</Link>} />
    <Notice>{error}</Notice>
    <div className="stat-grid">
      <StatCard title="Total analyses" value={loading ? "—" : total.toLocaleString()} icon={Activity} tone="blue" foot="Across all content types" />
      <StatCard title="Safe indicators" value={loading ? "—" : safe.toLocaleString()} icon={ShieldCheck} tone="green" foot={`${percentage(safe, total)}% of all analyses`} />
      <StatCard title="Suspicious" value={loading ? "—" : suspicious.toLocaleString()} icon={ShieldAlert} tone="purple" foot="Needs independent review" />
      <StatCard title="High risk" value={loading ? "—" : highRisk.toLocaleString()} icon={ShieldAlert} tone="red" foot="Avoid links and requests" />
      <StatCard title="Awareness score" value={loading ? "—" : `${Math.round(awarenessScore)}%`} icon={TrendingUp} tone="purple" foot="Keep learning to improve" />
    </div>
    <div className="dashboard-grid">
      <section className="panel activity-panel"><div className="panel-header"><div><h2>Activity overview</h2><p>Your scanning activity over time</p></div><span className="select-display">Last 7 days <ChevronDown size={14} /></span></div>
        <div className="chart-area">{loading ? <Loading /> : chart.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={chart} margin={{ top: 10, right: 12, bottom: 0, left: -20 }}><defs><linearGradient id="scanGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5068e8" stopOpacity={0.19} /><stop offset="95%" stopColor="#5068e8" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#edf0f6" vertical={false} /><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "#98a0b2", fontSize: 11 }} dy={10} /><YAxis tickLine={false} axisLine={false} tick={{ fill: "#98a0b2", fontSize: 11 }} allowDecimals={false} /><Tooltip contentStyle={{ border: "1px solid #e8ebf3", borderRadius: 12, boxShadow: "0 8px 25px #1c245014" }} /><Area type="monotone" dataKey="scans" stroke="#586eea" strokeWidth={2.5} fill="url(#scanGradient)" activeDot={{ r: 5, fill: "#586eea" }} /></AreaChart></ResponsiveContainer> : <EmptyState icon={Activity} title="Your activity will show here" message="Run your first analysis to start building an overview." action={<Link className="text-link" to="/scan">Start an analysis <ArrowRight size={15} /></Link>} />}</div>
      </section>
      <section className="panel breakdown-panel"><div className="panel-header"><div><h2>Analysis breakdown</h2><p>What you've checked</p></div><MoreHorizontal size={19} className="muted" /></div>
        <div className="breakdown-content">{loading ? <Loading /> : total ? <><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{ name: "Safe indicators", value: safe || 0 }, { name: "Suspicious", value: suspicious || 0 }, { name: "High risk", value: highRisk || 0 }, { name: "Uncategorized", value: Math.max(0, total - safe - threats) }]} innerRadius={55} outerRadius={73} paddingAngle={4} dataKey="value" stroke="none"><Cell fill="#37b88a" /><Cell fill="#f4b740" /><Cell fill="#f17477" /><Cell fill="#e9edf5" /></Pie><Tooltip /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{total}</strong><span>analyses</span></div></div><div className="legend"><span><i className="legend-safe" />Safe <b>{percentage(safe, total)}%</b></span><span><i className="legend-risk" />Suspicious <b>{percentage(suspicious, total)}%</b></span><span><i className="legend-other" />High risk <b>{percentage(highRisk, total)}%</b></span></div></> : <EmptyState icon={ShieldCheck} title="No breakdown yet" message="Your results will appear here after your first scan." />}</div>
      </section>
    </div>
    <section className="panel recent-panel"><div className="panel-header"><div><h2>Recent analyses</h2><p>Your latest security checks</p></div><Link className="text-link" to="/history">View history <ArrowRight size={15} /></Link></div>
      <Notice>{error}</Notice>
      {loading ? <Loading /> : scans.length ? <ScanTable scans={scans} /> : <EmptyState icon={FileSearch} title="No analyses yet" message="Start by checking a URL, email, or text message." action={<Link className="button button-outline" to="/scan">Start first analysis</Link>} />}
    </section>
    {!!scans[0]?.recommendations?.length && <section className="panel recent-panel"><div className="panel-header"><div><h2>Latest recommendations</h2><p>From your most recent analysis</p></div><ShieldCheck size={18} className="muted" /></div><ul className="recommendation-list">{scans[0].recommendations.map((item, index) => <li key={index}><span className="rule-check"><Check size={12} /></span>{item}</li>)}</ul></section>}
    <div className="safety-banner"><div className="safety-icon"><ShieldCheck size={22} /></div><div><strong>A quick reminder: stay cautious</strong><p>PhishGuard uses rule-based checks to highlight signals. A low-risk result isn't a guarantee—verify unexpected requests with the sender.</p></div><Link to="/learn">Learn more <ArrowRight size={15} /></Link></div>
  </>;
}

function StatCard({ title, value, icon: Icon, tone, foot }) { return <div className="stat-card"><div className="stat-top"><span>{title}</span><span className={`stat-icon icon-${tone}`}><Icon size={17} /></span></div><div className="stat-value">{value}</div><div className="stat-foot">{foot}</div></div>; }
function ScanTable({ scans, onDelete }) {
  return <div className="table-scroll"><table><thead><tr><th>CONTENT</th><th>TYPE</th><th>RESULT</th><th>WHEN</th><th aria-label="Actions" /></tr></thead><tbody>{scans.map((scan) => <tr key={scan._id || scan.id || `${scan.content}-${scanTime(scan)}`}><td><Link className="content-cell" to={`/history/${scan._id || scan.id}`} title={scan.content}>{scan.content || scan.subject || "Untitled content"}</Link></td><td><TypeLabel type={scan.type} /></td><td><RiskPill verdict={scan.verdict} /></td><td className="date-cell">{formatDate(scanTime(scan))}</td><td>{onDelete && <button className="table-icon" title="Delete scan" aria-label="Delete scan" onClick={() => onDelete(scan._id || scan.id)}><Trash2 size={15} /></button>}</td></tr>)}</tbody></table></div>;
}
function TypeLabel({ type }) {
  const value = String(type || "url").toLowerCase();
  const map = { url: [ExternalLink, "URL"], email: [Mail, "Email"], sms: [Smartphone, "SMS"], text: [MessageSquareText, "Text"] };
  const [Icon, label] = map[value] || map.url;
  return <span className="type-label"><Icon size={14} />{label}</span>;
}

const scanModes = [
  { id: "url", label: "URL", icon: ExternalLink, hint: "Paste a suspicious web address" },
  { id: "email", label: "Email", icon: Mail, hint: "Paste the sender, subject, and message" },
  { id: "sms", label: "SMS / text", icon: Smartphone, hint: "Paste the text message you received" },
];
function Scanner() {
  const [type, setType] = useState("url");
  const [content, setContent] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const mode = scanModes.find((item) => item.id === type);
  const submit = async (event) => {
    event.preventDefault(); setError(""); setResult(null);
    if (!content.trim()) { setError("Enter some content to analyze."); return; }
    setBusy(true);
    try { const { data } = await api.post(`/scans/${type}`, { input: content.trim() }); setResult(normalizeScan(data.scan || data)); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setBusy(false); }
  };
  return <><PageHeading eyebrow="CHECK BEFORE YOU CLICK" title="New analysis" description="Review a suspicious URL or message with clear, rule-based checks." />
    <div className="scanner-layout"><section className="panel scanner-panel"><div className="scanner-tabs" role="tablist" aria-label="Content type">{scanModes.map(({ id, label, icon: Icon }) => <button key={id} role="tab" aria-selected={type === id} className={`scanner-tab ${type === id ? "selected" : ""}`} onClick={() => { setType(id); setResult(null); setError(""); }}><Icon size={17} />{label}</button>)}</div>
      <form onSubmit={submit}><label className="field-label" htmlFor="scan-content">{type === "url" ? "Website address" : type === "email" ? "Email content" : "Text message"} <span className="required">*</span></label><p className="field-help">{mode.hint}. We won't open or navigate to any URL you provide.</p><textarea id="scan-content" value={content} onChange={(e) => setContent(e.target.value)} placeholder={type === "url" ? "https://example.com" : type === "email" ? "From: sender@example.com\nSubject: Verify your account\n\nPaste the message here…" : "Paste the text message here…"} rows={type === "url" ? 3 : 8} maxLength={10000} required aria-describedby="scan-safe-note" /><div className="textarea-meta"><span>{content.length}/10,000 characters</span>{type === "url" && <span>Do not visit suspicious links</span>}</div><Notice>{error}</Notice><button className="button button-primary scan-submit" type="submit" disabled={busy}>{busy ? <><span className="button-spinner" /> Checking…</> : <><Sparkles size={16} /> Analyze {type === "url" ? "URL" : type === "email" ? "email" : "message"}</>}</button><p className="safe-note" id="scan-safe-note"><LockKeyhole size={14} /> Your content is checked by rules—not by opening links. Never paste passwords or sensitive personal data.</p></form>
    </section><aside className="scanner-aside"><div className="panel how-panel"><div className="aside-icon"><ShieldCheck size={19} /></div><h3>How this check works</h3><p>PhishGuard reviews submitted text for common warning signs, such as suspicious wording, unusual URLs, and pressure tactics.</p><div className="rule-list"><div><span className="rule-check"><Check size={12} /></span>Rule-based indicators</div><div><span className="rule-check"><Check size={12} /></span>Plain-language findings</div><div><span className="rule-check"><Check size={12} /></span>No link navigation</div></div></div><div className="tip-card"><div className="tip-title"><CircleHelp size={17} /> Good to know</div><p>Automated checks can miss new scams. If a message feels off, contact the organization using details you find independently.</p></div></aside></div>
    {result && <ScanResult result={result} />}
  </>;
}

function ScanResult({ result }) {
  const risky = isRisky(result.verdict);
  const flags = Array.isArray(result.flags) ? result.flags : typeof result.flags === "string" ? [result.flags] : [];
  return <section className={`result-panel ${risky ? "result-warning" : "result-safe"}`} aria-live="polite"><div className="result-symbol">{risky ? <ShieldAlert size={24} /> : <ShieldCheck size={24} />}</div><div className="result-body"><div className="result-heading"><div><span className="eyebrow">RULE-BASED ANALYSIS</span><h2>{risky ? "Potential warning signs found" : "No strong warning signs found"}</h2></div><RiskPill verdict={result.verdict} /></div><p>{result.summary}</p><div className="score-row"><span>Risk score</span><div className="score-track"><i style={{ width: `${result.score}%` }} /></div><strong>{result.score}/100</strong></div>{flags.length > 0 && <div className="findings"><h3>Signals to review</h3><ul>{flags.map((flag, index) => <li key={index}><span className="finding-dot" />{typeof flag === "string" ? flag : flag.message || flag.description || JSON.stringify(flag)}</li>)}</ul></div>}<div className="result-disclaimer"><CircleHelp size={15} /> This is a rule-based assessment, not a guarantee of safety. Verify the source independently.</div></div></section>;
}

function History() {
  const [scans, setScans] = useState([]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [verdict, setVerdict] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params = {};
      if (query.trim()) params.q = query.trim();
      if (type !== "all") params.type = type;
      if (verdict !== "all") params.category = verdict;
      const { data } = await api.get("/user/scans", { params });
      setScans(scanList(data).map(normalizeScan));
    } catch (e) { setError(getErrorMessage(e)); setScans([]); }
    finally { setLoading(false); }
  }, [query, type, verdict]);
  useEffect(() => { const timer = setTimeout(refresh, 250); return () => clearTimeout(timer); }, [refresh]);
  const remove = async (id) => {
    if (!id) return;
    try { await api.delete(`/user/scans/${id}`); setScans((items) => items.filter((scan) => (scan._id || scan.id) !== id)); setNotice("Analysis deleted."); }
    catch (e) { setError(getErrorMessage(e)); }
  };
  const clearAll = async () => {
    try { await api.delete("/user/scans"); setScans([]); setNotice("Your scan history has been cleared."); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setConfirmClear(false); }
  };
  return <><PageHeading eyebrow="YOUR SECURITY JOURNAL" title="Scan history" description="Search, filter, and review your previous analyses." action={scans.length > 0 && <button className="button button-danger-ghost" onClick={() => setConfirmClear(true)}><Trash2 size={15} /> Clear history</button>} />
    <Notice>{error}</Notice><Notice variant="success">{notice}</Notice>
    <section className="panel history-panel"><div className="history-toolbar"><label className="search-field"><Search size={17} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search scanned content…" aria-label="Search scan history" /></label><div className="filter-control"><Filter size={15} /><label className="sr-only" htmlFor="type-filter">Filter by type</label><select id="type-filter" value={type} onChange={(e) => setType(e.target.value)}><option value="all">All types</option><option value="url">URL</option><option value="email">Email</option><option value="sms">SMS / text</option></select></div><div className="filter-control"><label className="sr-only" htmlFor="verdict-filter">Filter by result</label><select id="verdict-filter" value={verdict} onChange={(e) => setVerdict(e.target.value)}><option value="all">All results</option><option value="safe">Safe</option><option value="suspicious">Suspicious</option><option value="phishing">Phishing</option></select></div></div>
      {loading ? <Loading label="Loading your scans…" /> : scans.length ? <ScanTable scans={scans} onDelete={remove} /> : <EmptyState icon={Search} title="No matching analyses" message={query || type !== "all" || verdict !== "all" ? "Try changing or clearing your filters." : "Your past analyses will be listed here."} action={(query || type !== "all" || verdict !== "all") && <button className="button button-outline" onClick={() => { setQuery(""); setType("all"); setVerdict("all"); }}>Clear filters</button>} />}
    </section>
    {confirmClear && <ConfirmDialog title="Clear scan history?" message="This permanently removes all of your saved analyses. This action cannot be undone." onCancel={() => setConfirmClear(false)} onConfirm={clearAll} confirmLabel="Clear history" />}
  </>;
}

function ConfirmDialog({ title, message, onCancel, onConfirm, confirmLabel = "Confirm" }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}><div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div className="dialog-icon"><Trash2 size={20} /></div><h2 id="dialog-title">{title}</h2><p>{message}</p><div className="dialog-actions"><button className="button button-outline" onClick={onCancel}>Cancel</button><button className="button button-danger" onClick={onConfirm}>{confirmLabel}</button></div></div></div>;
}

function ScanDetails() {
  const { id } = useParams();
  const { data, loading, error } = useRemote(`/user/scans/${id}`);
  const scan = data ? normalizeScan(data.scan || data) : null;
  return <><PageHeading eyebrow="ANALYSIS RECORD" title="Scan details" description="Review what was submitted and the signals identified." action={<Link className="button button-outline" to="/history"><ArrowRight className="back-arrow" size={16} /> Back to history</Link>} /><Notice>{error}</Notice>{loading ? <Loading /> : scan ? <div className="panel detail-panel"><div className="detail-top"><TypeLabel type={scan.type} /><span className="date-cell">{formatDate(scanTime(scan))}</span></div><h2 className="detail-content">{scan.content || "Untitled content"}</h2><ScanResult result={scan} /></div> : <EmptyState title="Analysis not found" message="This record may have been removed." action={<Link className="button button-outline" to="/history">Back to history</Link>} />}</>;
}

const fallbackArticles = [
  { _id: "urgent", category: "SPOT THE SIGNS", readTime: "4 min read", title: "Why urgency is a scammer's favorite tool", summary: "Learn how pressure and tight deadlines are used to make you act before you think.", color: "lavender", icon: "⚡" },
  { _id: "links", category: "LINK SAFETY", readTime: "5 min read", title: "A safer way to check a suspicious link", summary: "Practical steps to verify a link without clicking or exposing your information.", color: "mint", icon: "↗" },
  { _id: "messages", category: "MESSAGE SMARTS", readTime: "3 min read", title: "The subtle clues hiding in fake messages", summary: "From sender details to odd requests, know what to look for in everyday messages.", color: "peach", icon: "✉" },
];
function Learn() {
  const { data: articleData, loading, error } = useRemote("/learning/articles", { articles: fallbackArticles });
  const [selected, setSelected] = useState(null);
  const articles = scanList(articleData?.articles || articleData);
  const displayArticles = articles.length ? articles : fallbackArticles;
  return <><PageHeading eyebrow="KNOWLEDGE IS YOUR BEST DEFENSE" title="Awareness center" description="Simple, practical guidance to help you stay one step ahead." action={<Link className="button button-primary" to="/quiz"><CircleHelp size={16} /> Take the quiz</Link>} />
    <Notice variant="success">Small habits make a big difference. Pause, verify, and report suspicious messages.</Notice><Notice>{error}</Notice>
    <div className="learn-hero"><div className="learn-hero-copy"><div className="eyebrow">A LITTLE KNOW-HOW GOES A LONG WAY</div><h2>Spot the signs.<br /><span>Trust your instincts.</span></h2><p>Scams are designed to catch anyone off guard. Build confidence with tips you can use every day.</p><Link className="button button-light" to="/quiz">Test your knowledge <ArrowRight size={16} /></Link></div><div className="learn-illustration"><div className="learn-orbit orbit-one" /><div className="learn-orbit orbit-two" /><div className="learn-shield"><ShieldCheck size={66} /></div><span className="orbit-tag tag-one"><Mail size={15} /></span><span className="orbit-tag tag-two"><ExternalLink size={15} /></span><span className="orbit-tag tag-three"><Check size={16} /></span></div></div>
    <div className="section-title-row"><div><h2>Explore the essentials</h2><p>Short reads for safer digital habits</p></div><span className="article-count">{displayArticles.length} guides</span></div>
    {loading && !articleData ? <Loading /> : <div className="article-grid">{displayArticles.map((article, index) => <article className="article-card" key={article._id || article.id || index}><div className={`article-art art-${article.color || ["lavender", "mint", "peach"][index % 3]}`}><span className="article-symbol">{article.icon || ["⚡", "↗", "✉"][index % 3]}</span><span className="article-art-label">PHISHGUARD FIELD GUIDE</span></div><div className="article-content"><div className="article-meta"><span>{article.category || "SAFETY GUIDE"}</span><span>{article.readTime || "4 min read"}</span></div><h3>{article.title}</h3><p>{article.summary || article.description}</p><button className="text-link" onClick={() => setSelected(article)}>Read guide <ArrowRight size={15} /></button></div></article>)}</div>}
    {selected && <ArticleDialog article={selected} onClose={() => setSelected(null)} />}
  </>;
}
function ArticleDialog({ article, onClose }) {
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div className="article-dialog" role="dialog" aria-modal="true" aria-labelledby="article-title"><button className="dialog-close" aria-label="Close guide" onClick={onClose}><X size={19} /></button><div className="eyebrow">{article.category || "SAFETY GUIDE"} · {article.readTime || "4 min read"}</div><h2 id="article-title">{article.title}</h2><p className="article-dialog-summary">{article.summary || article.description}</p><div className="article-body">{article.body || article.content ? <p>{article.body || article.content}</p> : <><h3>Take a moment before you act</h3><p>Scammers often make a request feel urgent, personal, or too good to be true. Those feelings are a cue to pause and verify—not a reason to rush.</p><h3>Make verification a habit</h3><p>Check the sender using a trusted route you already know. Don't reply to the suspicious message or use its links or phone numbers. When in doubt, contact the organization through its official app or website that you open yourself.</p><ul><li>Look closely at the sender's full address.</li><li>Be wary of requests for passwords, codes, payment, or secrecy.</li><li>Report suspicious messages using your organization's process.</li></ul></>}</div><button className="button button-outline" onClick={onClose}>Got it</button></div></div>;
}

function Quiz() {
  const [quizList, setQuizList] = useState([]);
  const [history, setHistory] = useState([]);
  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState(null);
  const [result, setResult] = useState(null);
  const [runKey, setRunKey] = useState(0);
  const [timed, setTimed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [timedOut, setTimedOut] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [quizResponse, historyResponse] = await Promise.all([api.get("/learning/quizzes"), api.get("/learning/quiz-progress")]);
      const list = scanList(quizResponse.data?.quizzes || quizResponse.data);
      setQuizList(list);
      setHistory(scanList(historyResponse.data?.history || historyResponse.data?.attempts || historyResponse.data));
      chooseQuestion(list);
    } catch (e) { setError(getErrorMessage(e)); setQuestion(null); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const chooseQuestion = (list = quizList) => {
    const candidates = list.flatMap((quiz) => (quiz.questions || []).map((q) => ({ ...q, quizId: quiz._id || quiz.id, quizTitle: quiz.title })));
    if (!candidates.length) { setQuestion(null); return; }
    const shuffled = candidates.slice().sort(() => Math.random() - 0.5);
    const next = shuffled.find((candidate) => candidate._id !== question?._id) || shuffled[0];
    setQuestion({ ...next, choices: (next.options || next.choices || []).map((option) => typeof option === "string" ? option : option.text || option.label) });
    setAnswer(null); setResult(null); setSecondsLeft(30); setTimedOut(false);
  };
  const submit = async (selectedAnswer = answer, expired = false) => {
    if (!question || (selectedAnswer === null && !expired)) return;
    if (expired) setTimedOut(false);
    setBusy(true); setError("");
    try {
      const { data } = await api.post(`/learning/quizzes/${question.quizId}/submit`, { questionId: question._id || question.id, answer: selectedAnswer, selectedAnswer });
      setResult(data); setHistory((items) => [data.attempt || data, ...items]);
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setBusy(false); }
  };
  useEffect(() => {
    if (!timed || !question || result) return;
    setSecondsLeft(30);
    const timer = setInterval(() => setSecondsLeft((current) => Math.max(0, current - 1)), 1000);
    return () => clearInterval(timer);
  }, [timed, question?._id, question?.id, runKey, result]);
  useEffect(() => {
    if (timed && question && !result && secondsLeft === 0) setTimedOut(true);
  }, [timed, question, result, secondsLeft]);
  useEffect(() => {
    if (timedOut && !busy && !result) submit(answer, true);
  }, [timedOut, busy, result, answer, question]);
  const next = () => { setRunKey((key) => key + 1); chooseQuestion(); };
  const score = result?.score ?? result?.correctAnswers ?? result?.percentage;
  const correct = result?.correct ?? result?.isCorrect ?? (result?.correctAnswer !== undefined && String(result.correctAnswer) === String(answer));
  return <><PageHeading eyebrow="PRACTICE MAKES PREPARED" title="Security quiz" description="Try a quick challenge to sharpen your scam-spotting instincts." action={<Link className="button button-outline" to="/learn"><BookOpen size={16} /> Browse guides</Link>} /><Notice>{error}</Notice>
    <div className="quiz-layout"><section className="panel quiz-panel"><div className="quiz-label"><span className="quiz-label-icon"><Sparkles size={15} /></span> QUICK CHALLENGE <span className="random-tag">RANDOMIZED</span><label className="quiz-timer-toggle"><input type="checkbox" checked={timed} onChange={(event) => setTimed(event.target.checked)} />30s timer</label></div>{loading ? <Loading label="Finding a question…" /> : question ? <><div className="quiz-question-top"><span>{question.quizTitle || "SECURITY BASICS"}</span><span>{timed && !result ? `${secondsLeft}s left · ` : ""}Question {runKey + 1}</span></div><h2>{question.question || question.prompt || question.text}</h2><fieldset className="answer-options" disabled={!!result || busy || timedOut}><legend className="sr-only">Choose your answer</legend>{question.choices.map((choice, index) => <label key={index} className={`answer-option ${answer === index ? "answer-selected" : ""} ${result && index === (result.correctIndex ?? result.correctAnswer ?? result.correctOption) ? "answer-correct" : ""}`}><input type="radio" name="quiz-answer" value={index} checked={answer === index} onChange={() => setAnswer(index)} /><span className="answer-letter">{String.fromCharCode(65 + index)}</span><span>{choice}</span>{result && index === (result.correctIndex ?? result.correctAnswer ?? result.correctOption) && <CheckCircle2 className="answer-check" size={17} />}</label>)}</fieldset>{result && <div className={`quiz-explanation ${correct ? "explanation-correct" : "explanation-incorrect"}`}><strong>{answer === null ? "Time's up" : correct ? "That's right!" : "Not quite—here's why"}</strong><p>{result.explanation || result.feedback || question.explanation || "Look for requests that pressure you to act quickly or share sensitive details."}</p></div>}<div className="quiz-actions">{result ? <button className="button button-primary" onClick={next}>Next question <ArrowRight size={16} /></button> : <button className="button button-primary" disabled={answer === null || busy} onClick={submit}>{busy ? "Checking…" : "Check answer"} <ArrowRight size={16} /></button>}</div></> : <EmptyState icon={CircleHelp} title="No quiz questions available" message="Check back when the awareness quizzes are ready." />}</section>
      <aside className="panel quiz-side"><div className="quiz-side-icon"><TrendingUp size={19} /></div><h3>Your learning journey</h3><p>Each question is selected at random. Read the explanation to turn each answer into a safer habit.</p><div className="quiz-stat"><span>Completed attempts</span><strong>{history.length}</strong></div><div className="quiz-stat"><span>Average score</span><strong>{history.length ? `${Math.round(history.reduce((sum, item) => sum + Number(item.score || item.percentage || 0), 0) / history.length)}%` : "—"}</strong></div><div className="mini-history">{history.slice(0, 3).map((attempt, index) => <div key={attempt._id || index}><span className="history-check"><Check size={12} /></span><span>{attempt.title || attempt.quizTitle || `Quiz attempt ${history.length - index}`}</span><strong>{attempt.score ?? attempt.percentage ?? "✓"}{typeof attempt.score === "number" && attempt.score <= 100 ? "%" : ""}</strong></div>)}</div><Link className="text-link" to="/learn">Read awareness guides <ArrowRight size={14} /></Link></aside>
    </div>
  </>;
}

function Profile() {
  const { user: authUser, setUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { api.get("/user/profile").then(({ data }) => setProfile(data.user || data)).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false)); }, []);
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setNotice(""); setError("");
    try { const { data } = await api.patch("/user/profile", { name: profile.name }); const updated = data.user || data; setProfile(updated); setUser((current) => ({ ...current, ...updated })); setNotice("Your profile has been updated."); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setBusy(false); }
  };
  const value = profile || authUser || {};
  return <><PageHeading eyebrow="YOUR ACCOUNT" title="My profile" description="Manage your personal information and account details." /><Notice>{error}</Notice><Notice variant="success">{notice}</Notice>{loading ? <Loading /> : <div className="profile-layout"><section className="panel profile-panel"><div className="profile-heading"><span className="profile-avatar">{(value.name || value.email || "U").slice(0, 1).toUpperCase()}</span><div><h2>Personal information</h2><p>Update the name associated with your account.</p></div></div><form onSubmit={save} className="profile-form"><label className="field-label" htmlFor="profile-name">Full name</label><input id="profile-name" type="text" value={value.name || ""} onChange={(e) => setProfile({ ...value, name: e.target.value })} required maxLength={100} /><label className="field-label" htmlFor="profile-email">Email address</label><input id="profile-email" type="email" value={value.email || ""} readOnly /><p className="field-help">Your email is used to sign in and can't be changed here.</p><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></form></section><aside className="panel account-panel"><div className="account-panel-icon"><LockKeyhole size={18} /></div><h3>Account security</h3><p>Keep your account secure with a unique, strong password. Never share sign-in codes with anyone.</p><Link className="text-link" to="/forgot-password">Reset your password <ArrowRight size={14} /></Link><div className="account-meta"><span>Account role</span><strong>{value.role || "Member"}</strong></div></aside></div>}</>;
}

function Admin() {
  const { user } = useAuth();
  const overview = useRemote("/admin/overview");
  const [users, setUsers] = useState([]);
  const [usersError, setUsersError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => { if (user?.role !== "admin") return; api.get("/admin/users").then(({ data }) => setUsers(scanList(data.users || data))).catch((e) => setUsersError(getErrorMessage(e))); }, [user]);
  if (user?.role !== "admin") return <><PageHeading eyebrow="RESTRICTED AREA" title="Admin overview" /><div className="panel admin-denied"><LockKeyhole size={28} /><h2>Admin access required</h2><p>This area is only available to administrator accounts.</p><Link to="/" className="button button-outline">Return to dashboard</Link></div></>;
  const stats = overview.data?.stats || overview.data || {};
  const filtered = users.filter((item) => `${item.name || ""} ${item.email || ""}`.toLowerCase().includes(search.toLowerCase()));
  const toggle = async (person) => {
    const id = person._id || person.id;
    setBusyId(id);
    try { const { data } = await api.patch(`/admin/users/${id}/status`, { active: !(person.active ?? person.isActive ?? true) }); setUsers((items) => items.map((item) => (item._id || item.id) === id ? { ...item, ...(data.user || data) } : item)); }
    catch (e) { setUsersError(getErrorMessage(e)); }
    finally { setBusyId(""); }
  };
  const flagged = stats.flaggedScans ?? stats.threats ?? ((stats.scansByCategory?.suspicious || 0) + (stats.scansByCategory?.phishing || 0));
  return <><PageHeading eyebrow="ADMINISTRATION" title="Admin overview" description="A high-level view of platform usage and accounts." /><Notice>{overview.error || usersError}</Notice><div className="stat-grid admin-stats"><StatCard title="Registered users" value={overview.loading ? "—" : (stats.totalUsers ?? stats.users ?? users.length).toLocaleString()} icon={Users} tone="blue" foot="Platform accounts" /><StatCard title="Total analyses" value={overview.loading ? "—" : Number(stats.totalScans ?? stats.scans ?? 0).toLocaleString()} icon={Activity} tone="purple" foot="All-time scan volume" /><StatCard title="Flagged results" value={overview.loading ? "—" : Number(flagged).toLocaleString()} icon={ShieldAlert} tone="red" foot="Potential threats detected" /><StatCard title="Active users" value={overview.loading ? "—" : Number(stats.activeUsers ?? 0).toLocaleString()} icon={CheckCircle2} tone="green" foot="Currently active accounts" /></div><section className="panel admin-users"><div className="panel-header"><div><h2>User management</h2><p>Review and manage account access</p></div><label className="search-field admin-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a user…" aria-label="Search users" /></label></div>{usersError ? <EmptyState title="Could not load users" message={usersError} /> : <div className="table-scroll"><table><thead><tr><th>USER</th><th>ROLE</th><th>STATUS</th><th>JOINED</th><th>ACTION</th></tr></thead><tbody>{filtered.map((person) => { const id = person._id || person.id; const active = person.active ?? person.isActive ?? true; return <tr key={id}><td><div className="admin-person"><span className="avatar">{(person.name || person.email || "U").slice(0, 1).toUpperCase()}</span><div><strong>{person.name || "Unnamed user"}</strong><small>{person.email}</small></div></div></td><td>{person.role || "Member"}</td><td><span className={`status-pill ${active ? "status-active" : "status-inactive"}`}>{active ? "Active" : "Inactive"}</span></td><td className="date-cell">{formatDate(person.createdAt)}</td><td><button className={`button button-small ${active ? "button-outline" : "button-primary"}`} disabled={busyId === id} onClick={() => toggle(person)}>{busyId === id ? "Updating…" : active ? "Deactivate" : "Activate"}</button></td></tr>; })}</tbody></table>{!filtered.length && !usersError && <EmptyState title="No users found" message="Try a different search term." />}</div>}</section><AdminContentManager /></>;
}

function AdminContentManager() {
  const [articles, setArticles] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [article, setArticle] = useState({ id: "", title: "", slug: "", category: "", summary: "", content: "", published: true });
  const [quizId, setQuizId] = useState("");
  const [quizJson, setQuizJson] = useState(JSON.stringify({ title: "New awareness quiz", description: "Practice identifying common warning signs.", published: true, questions: [{ prompt: "What should you do with an unexpected urgent request?", options: ["Act immediately", "Verify it through a trusted channel"], correctOption: 1, explanation: "Pause and verify unexpected requests through a separate trusted route." }] }, null, 2));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const reload = useCallback(async () => {
    try {
      const [articleResponse, quizResponse] = await Promise.all([api.get("/admin/articles"), api.get("/admin/quizzes")]);
      setArticles(scanList(articleResponse.data));
      setQuizzes(scanList(quizResponse.data));
    } catch (e) { setError(getErrorMessage(e)); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const saveArticle = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const payload = { title: article.title, slug: article.slug, category: article.category, summary: article.summary, content: article.content, published: article.published };
      if (article.id) await api.patch(`/admin/articles/${article.id}`, payload);
      else await api.post("/admin/articles", payload);
      setArticle({ id: "", title: "", slug: "", category: "", summary: "", content: "", published: true });
      setNotice("Awareness guide saved."); await reload();
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setBusy(false); }
  };
  const saveQuiz = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const payload = JSON.parse(quizJson);
      if (quizId) await api.patch(`/admin/quizzes/${quizId}`, payload);
      else await api.post("/admin/quizzes", payload);
      setQuizId(""); setNotice("Quiz saved."); await reload();
    } catch (e) { setError(e instanceof SyntaxError ? "Quiz content must be valid JSON." : getErrorMessage(e)); }
    finally { setBusy(false); }
  };
  const removeArticle = async (id) => {
    if (!window.confirm("Delete this awareness guide?")) return;
    try { await api.delete(`/admin/articles/${id}`); setArticles((items) => items.filter((item) => item._id !== id)); setNotice("Awareness guide deleted."); }
    catch (e) { setError(getErrorMessage(e)); }
  };
  const removeQuiz = async (id) => {
    if (!window.confirm("Delete this quiz and remove it from published learning content?")) return;
    try { await api.delete(`/admin/quizzes/${id}`); setQuizzes((items) => items.filter((item) => item._id !== id)); setNotice("Quiz deleted."); }
    catch (e) { setError(getErrorMessage(e)); }
  };
  const editQuiz = (item) => {
    setQuizId(item._id);
    setQuizJson(JSON.stringify({ title: item.title, description: item.description, published: item.published, questions: item.questions.map(({ prompt, options, correctOption, explanation }) => ({ prompt, options, correctOption, explanation })) }, null, 2));
  };
  return <><AdminAnalytics /><PageHeading eyebrow="CONTENT TOOLS" title="Awareness content" description="Publish and maintain educational guides and quiz questions." /><Notice>{error}</Notice><Notice variant="success">{notice}</Notice><div className="admin-content-grid"><section className="panel admin-users"><div className="panel-header"><div><h2>{article.id ? "Edit guide" : "Create a guide"}</h2><p>Use fictional examples and practical safety advice.</p></div></div><form className="profile-form" onSubmit={saveArticle}><label className="field-label" htmlFor="article-title">Title</label><input id="article-title" value={article.title} onChange={(e) => setArticle({ ...article, title: e.target.value })} maxLength={180} required /><label className="field-label" htmlFor="article-slug">URL slug</label><input id="article-slug" value={article.slug} onChange={(e) => setArticle({ ...article, slug: e.target.value })} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /><label className="field-label" htmlFor="article-category">Category</label><input id="article-category" value={article.category} onChange={(e) => setArticle({ ...article, category: e.target.value })} maxLength={80} required /><label className="field-label" htmlFor="article-summary">Summary</label><textarea id="article-summary" value={article.summary} onChange={(e) => setArticle({ ...article, summary: e.target.value })} maxLength={500} required rows={2} /><label className="field-label" htmlFor="article-content">Guide content</label><textarea id="article-content" value={article.content} onChange={(e) => setArticle({ ...article, content: e.target.value })} maxLength={30000} required rows={8} /><label className="check-label"><input type="checkbox" checked={article.published} onChange={(e) => setArticle({ ...article, published: e.target.checked })} /> Published</label><div className="dialog-actions"><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : article.id ? "Update guide" : "Create guide"}</button>{article.id && <button type="button" className="button button-outline" onClick={() => setArticle({ id: "", title: "", slug: "", category: "", summary: "", content: "", published: true })}>Cancel edit</button>}</div></form><div className="admin-content-list">{articles.map((item) => <div className="admin-content-row" key={item._id}><div><strong>{item.title}</strong><small>{item.published ? "Published" : "Draft"} · {item.category}</small></div><div><button className="button button-small button-outline" onClick={() => setArticle({ id: item._id, title: item.title, slug: item.slug, category: item.category, summary: item.summary, content: item.content, published: item.published })}>Edit</button><button className="button button-small button-danger-ghost" onClick={() => removeArticle(item._id)}>Delete</button></div></div>)}</div></section><section className="panel admin-users"><div className="panel-header"><div><h2>{quizId ? "Edit quiz" : "Create a quiz"}</h2><p>Quiz JSON includes questions, options, correctOption index, and explanation.</p></div></div><form className="profile-form" onSubmit={saveQuiz}><label className="field-label" htmlFor="quiz-json">Quiz definition</label><textarea id="quiz-json" className="code-input" value={quizJson} onChange={(e) => setQuizJson(e.target.value)} rows={18} spellCheck="false" required /><div className="dialog-actions"><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : quizId ? "Update quiz" : "Create quiz"}</button>{quizId && <button type="button" className="button button-outline" onClick={() => setQuizId("")}>Cancel edit</button>}</div></form><div className="admin-content-list">{quizzes.map((item) => <div className="admin-content-row" key={item._id}><div><strong>{item.title}</strong><small>{item.published ? "Published" : "Draft"} · {item.questions.length} questions</small></div><div><button className="button button-small button-outline" onClick={() => editQuiz(item)}>Edit</button><button className="button button-small button-danger-ghost" onClick={() => removeQuiz(item._id)}>Delete</button></div></div>)}</div></section></div></>;
}

function AdminAnalytics() {
  const { data, loading, error } = useRemote("/admin/reports");
  const { data: auditData, error: auditError } = useRemote("/admin/audit-logs?limit=6");
  const typeNames = { url: "URLs", email: "Emails", sms: "SMS" };
  const types = (data?.byType || []).map((item) => ({ ...item, label: typeNames[item._id] || item._id }));
  const risks = (data?.byCategory || []).map((item) => ({ ...item, label: item._id }));
  const recentRegistrations = (data?.registrations || []).reduce((total, item) => total + item.count, 0);
  const colors = ["#5d70e3", "#37b88a", "#f17477", "#f4b740"];
  return <><PageHeading eyebrow="PLATFORM INSIGHTS" title="Admin analytics" description="Review activity, risk trends, and common indicators." /><Notice>{error || auditError}</Notice><div className="stat-grid admin-stats"><StatCard title="New users (30 days)" value={loading ? "—" : recentRegistrations.toLocaleString()} icon={Users} tone="green" foot="Recent registrations" /></div><div className="admin-analytics-grid"><section className="panel"><div className="panel-header"><div><h2>Daily scans</h2><p>Last 30 days</p></div></div>{loading ? <Loading /> : <div className="admin-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data?.dailyScans || []}><CartesianGrid stroke="#edf0f6" vertical={false} /><XAxis dataKey="_id" tickFormatter={(value) => value.slice(5)} tickLine={false} axisLine={false} tick={{ fill: "#98a0b2", fontSize: 9 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: "#98a0b2", fontSize: 9 }} allowDecimals={false} /><Tooltip /><Area type="monotone" dataKey="count" name="Scans" stroke="#586eea" fill="#586eea22" /></AreaChart></ResponsiveContainer></div>}</section><section className="panel"><div className="panel-header"><div><h2>Risk distribution</h2><p>All recorded scans</p></div></div><div className="admin-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={risks} dataKey="count" nameKey="label" innerRadius={45} outerRadius={66} paddingAngle={3}><Cell fill="#37b88a" /><Cell fill="#f4b740" /><Cell fill="#f17477" /></Pie><Tooltip /></PieChart></ResponsiveContainer></div><div className="admin-legend">{risks.map((item, index) => <span key={item._id}><i style={{ backgroundColor: colors[index % colors.length] }} />{item.label}: {item.count}</span>)}</div></section><section className="panel"><div className="panel-header"><div><h2>Scan type distribution</h2><p>All recorded scans</p></div></div><div className="admin-type-list">{types.map((item) => <div key={item._id}><span>{item.label}</span><strong>{item.count}</strong><small>Avg risk {Math.round(item.averageScore || 0)}%</small></div>)}</div><div className="admin-content-list"><strong className="admin-subheading">Weekly scan volume</strong>{(data?.weeklyScans || []).slice(-5).map((item) => <div className="admin-content-row" key={item._id}><span>{item._id}</span><strong>{item.count} scans</strong></div>)}</div><div className="admin-content-list"><strong className="admin-subheading">Monthly scan volume</strong>{(data?.monthlyScans || []).slice(-6).map((item) => <div className="admin-content-row" key={item._id}><span>{item._id}</span><strong>{item.count} scans</strong></div>)}</div></section><section className="panel"><div className="panel-header"><div><h2>Common indicators</h2><p>Most frequent in the last 30 days</p></div></div><div className="admin-content-list">{(data?.commonIndicators || []).map((item) => <div className="admin-content-row" key={item._id}><span>{item._id}</span><strong>{item.count}</strong></div>)}</div><div className="admin-content-list"><strong className="admin-subheading">Recent audit activity</strong>{scanList(auditData).slice(0, 6).map((item) => <div className="admin-content-row" key={item._id || item.id}><span>{item.action}</span><small>{formatDate(item.createdAt)}</small></div>)}</div></section></div></>;
}

function AuthPage({ mode }) {
  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isForgot = mode === "forgot";
  const isReset = mode === "reset";
  const isVerify = mode === "verify";
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "", token: new URLSearchParams(window.location.search).get("token") || "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const title = isLogin ? "Welcome back" : isRegister ? "Create your account" : isForgot ? "Forgot your password?" : isVerify ? "Verify your email" : "Set a new password";
  const subtitle = isLogin ? "Sign in to your PhishGuard workspace." : isRegister ? "Start building safer digital habits today." : isForgot ? "We'll send you a link to reset your password." : isVerify ? "Confirm your email address to activate your account." : "Choose a strong new password for your account.";
  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  useEffect(() => {
    if (!isVerify || !form.token) return;
    setBusy(true);
    api.post("/auth/verify-email", { token: form.token })
      .then(() => setNotice("Email verified. You can now sign in."))
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setBusy(false));
  }, [isVerify, form.token]);
  const resendVerification = async () => {
    try {
      await api.post("/auth/resend-verification", { email: registeredEmail });
      setNotice("If the account is still unverified, new instructions will be sent.");
    } catch (e) { setError(getErrorMessage(e)); }
  };
  if (isVerify) return <div className="auth-form-wrap"><Link to="/login" className="auth-mobile-brand"><span className="brand-mark"><ShieldCheck size={20} /></span>phishguard</Link><div className="auth-heading"><div className="eyebrow">ACCOUNT VERIFICATION</div><h2>{title}</h2><p>{busy ? "Checking your verification link…" : "Confirm your email address to activate your account."}</p></div><Notice>{error}</Notice><Notice variant="success">{notice}</Notice><div className="auth-switch"><Link to="/login">Back to sign in</Link></div></div>;
  const submit = async (event) => {
    event.preventDefault(); setError(""); setNotice("");
    if ((isRegister || isReset) && form.password !== form.confirmPassword) { setError("Your passwords do not match."); return; }
    setBusy(true);
    try {
      if (isForgot) { await api.post("/auth/forgot-password", { email: form.email }); setNotice("If an account exists for this email, you'll receive password reset instructions."); }
      else if (isReset) { await api.post("/auth/reset-password", { token: form.token, password: form.password }); setNotice("Password updated. You can now sign in."); }
      else if (isRegister) {
        const { data } = await api.post("/auth/register", { name: form.name, email: form.email, password: form.password });
        setRegisteredEmail(form.email);
        setNotice(data.message || "Account created. Verify your email before signing in.");
      } else {
        const { data } = await api.post("/auth/login", { email: form.email, password: form.password });
        setUser(data.user || data);
        navigate(location.state?.from?.pathname || "/", { replace: true });
      }
    } catch (e) { setError(getErrorMessage(e, "Please check your details and try again.")); }
    finally { setBusy(false); }
  };
  return <div className="auth-form-wrap"><Link to="/" className="auth-mobile-brand"><span className="brand-mark"><ShieldCheck size={20} /></span>phishguard</Link><div className="auth-heading"><div className="eyebrow">{isLogin ? "GOOD TO HAVE YOU BACK" : isRegister ? "GET STARTED" : "ACCOUNT RECOVERY"}</div><h2>{title}</h2><p>{subtitle}</p></div><Notice>{error}</Notice><Notice variant="success">{notice}</Notice>
    <form className="auth-form" onSubmit={submit}>{isReset && <div className="form-field"><label htmlFor="token">Reset token</label><input id="token" value={form.token} onChange={update("token")} autoComplete="one-time-code" required placeholder="Paste the token from your reset link" /></div>}{isRegister && <div className="form-field"><label htmlFor="name">Full name</label><input id="name" value={form.name} onChange={update("name")} autoComplete="name" required maxLength={100} placeholder="Your name" /></div>}{!isReset && <div className="form-field"><label htmlFor="email">Email address</label><input id="email" type="email" value={form.email} onChange={update("email")} autoComplete="email" required placeholder="you@example.com" /></div>}{!isForgot && <div className="form-field"><label htmlFor="password">Password{(isRegister || isReset) && <span className="label-hint">At least 10 characters</span>}</label><input id="password" type="password" value={form.password} onChange={update("password")} autoComplete={isLogin ? "current-password" : "new-password"} minLength={isRegister || isReset ? 10 : undefined} required placeholder="Enter your password" />{isLogin && <div className="forgot-link"><Link to="/forgot-password">Forgot password?</Link></div>}</div>}{(isRegister || isReset) && <div className="form-field"><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" type="password" value={form.confirmPassword} onChange={update("confirmPassword")} autoComplete="new-password" minLength={10} required placeholder="Enter your password again" /></div>}<button className="button button-primary auth-submit" disabled={busy}>{busy ? "Please wait…" : isLogin ? "Sign in" : isRegister ? "Create account" : isForgot ? "Send reset instructions" : "Update password"} <ArrowRight size={16} /></button></form>
    {registeredEmail && <button className="text-link resend-verification" onClick={resendVerification}>Resend verification email <ArrowRight size={14} /></button>}
    {!isForgot && !isReset && <div className="auth-switch">{isLogin ? "New to PhishGuard?" : "Already have an account?"} <Link to={isLogin ? "/register" : "/login"}>{isLogin ? "Create an account" : "Sign in"}</Link></div>}{(isForgot || isReset) && <div className="auth-switch"><Link to="/login">← Back to sign in</Link></div>}<p className="auth-legal"><LockKeyhole size={13} /> Your account information is protected and never shared.</p>
  </div>;
}

export default App;
