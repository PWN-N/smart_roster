import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import { http } from "../../api/http";
import { apiError } from "../../api/http";
import { useAuth } from "../../auth/AuthContext";
import "./auth.css";

export default function AuthPage({ register = false }: { register?: boolean }) {
  const { user, refresh, loading } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (loading) return <div className="auth-loading">Checking your session…</div>;
  if (user) return <Navigate to="/" replace />;
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError("");
    if (register && password !== confirmPassword) { setError("Passwords do not match"); return; }
    if (register && !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}/.test(password)) { setError("Use 8 or more characters with uppercase, lowercase, number, and symbol"); return; }
    setBusy(true);
    try {
      await http.post(`/auth/${register ? "register" : "login"}`, register ? { name, email, password, confirmPassword } : { email, password });
      if (register) navigate("/login", { replace: true }); else { await refresh(); navigate("/", { replace: true }); }
    } catch (reason) { setError(apiError(reason)); } finally { setBusy(false); }
  }
  return <main className="auth-screen"><section className="auth-card"><div className="auth-brand"><span><CalendarCheck size={23}/></span><div><strong>Smart Roster</strong><small>Workforce management</small></div></div><div className="auth-intro"><h1>{register ? "Create your account" : "Welcome back"}</h1><p>{register ? "Set up your Smart Roster account to get started." : "Sign in to continue to your workspace."}</p></div>{error && <div className="auth-error" role="alert">{error}</div>}<form onSubmit={submit} className="auth-form">{register && <label>Full name<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} required maxLength={120}/></label>}<label>Email address<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={254}/></label><label>Password<input type="password" autoComplete={register ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} required minLength={register ? 8 : 1}/></label>{register && <label>Confirm password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required/></label>}<button className="auth-submit" disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button></form><p className="auth-switch">{register ? "Already have an account?" : "New to Smart Roster?"} <Link to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create an account"}</Link></p></section><p className="auth-foot">Secure access to your workforce workspace</p></main>;
}
