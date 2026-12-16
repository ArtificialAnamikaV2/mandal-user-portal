import React, { useState, useEffect } from 'react';
import { Shield, User, Lock, CheckCircle, Clock, ArrowRight, Plus, RefreshCw, KeyRound, Building2, Phone, Briefcase, FileText, History, LogOut } from 'lucide-react';

interface Task {
  id: string;
  candidate_name: string;
  phone: string;
  trade: string;
  recruiter: string;
  assigned_staff: string;
  stage: string;
  rate: string;
  notes: string;
  history: Array<{ at: string; by: string; action: string; note: string }>;
  created_at: string;
}

interface Staff {
  id: string;
  name: string;
  username: string;
  role: string;
}

export default function App() {
  const [user, setUser] = useState<Staff | null>(() => {
    try {
      const saved = localStorage.getItem('mandal_portal_user');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tasks, setTasks] = useState<Task[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'board' | 'create' | 'settings'>('board');

  // New task form state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newTrade, setNewTrade] = useState('');
  const [newRate, setNewRate] = useState('');
  const [newAssigned, setNewAssigned] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Password change state
  const [newPassword, setNewPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks');
      const data = await res.json();
      if (data.ok) setTasks(data.tasks);
    } catch (err) { console.error(err); }
  };

  const fetchStaff = async () => {
    try {
      const res = await fetch('/api/staff');
      const data = await res.json();
      if (data.ok) {
        setStaffList(data.staff);
        if (!newAssigned && data.staff.length > 0) setNewAssigned(data.staff[0].name);
      }
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    if (user) {
      fetchTasks();
      fetchStaff();
      const interval = setInterval(fetchTasks, 10000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (data.ok) {
        setUser(data.user);
        localStorage.setItem('mandal_portal_user', JSON.stringify(data.user));
      } else {
        setLoginError(data.error || 'Login fail ho gaya');
      }
    } catch {
      setLoginError('Server connection error');
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('mandal_portal_user');
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName: newName,
          phone: newPhone,
          trade: newTrade,
          rate: newRate,
          assignedStaff: newAssigned || user?.name || 'Artificial Anant',
          recruiter: user?.name || 'Artificial Anant',
          notes: newNotes
        })
      });
      if (res.ok) {
        setNewName('');
        setNewPhone('');
        setNewTrade('');
        setNewRate('');
        setNewNotes('');
        setActiveTab('board');
        fetchTasks();
      }
    } catch (err) { console.error(err); }
  };

  const handleUpdateTaskStage = async (taskId: string, nextStage: string, staff: string, noteText: string) => {
    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: nextStage, assignedStaff: staff, note: noteText, updatedBy: user?.name })
      });
      fetchTasks();
    } catch (err) { console.error(err); }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim()) return;
    try {
      const res = await fetch('/api/staff/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user?.username, newPassword })
      });
      const data = await res.json();
      if (data.ok) {
        setPwdMsg('Password successfully update ho gaya!');
        setNewPassword('');
      } else {
        setPwdMsg('Error updating password');
      }
    } catch { setPwdMsg('Network error'); }
  };

  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', padding: 20 }}>
        <div style={{ width: '100%', maxWidth: 420, background: '#1e293b', border: '1px solid #334155', borderRadius: 16, padding: 32, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)' }}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ display: 'inline-flex', padding: 12, background: 'rgba(16, 185, 129, 0.1)', borderRadius: 12, color: '#10b981', marginBottom: 12 }}>
              <Building2 size={32} />
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: '#f8fafc', margin: '0 0 4px 0' }}>Mandal WorkForce Portal</h1>
            <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>Staff & Task Handover Login</p>
          </div>

          {loginError && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', color: '#fca5a5', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 16, textAlign: 'center' }}>
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter username (e.g. admin)"
                required
                style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: '#f8fafc', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: '#f8fafc', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
              />
            </div>
            <button
              type="submit"
              style={{ width: '100%', padding: '12px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, fontSize: 15, cursor: 'pointer', transition: 'background 0.2s' }}
            >
              Secure Login
            </button>
          </form>
          <div style={{ textAlign: 'center', marginTop: 20, fontSize: 11, color: '#64748b' }}>
            Managed by Artificial Anamika · CEO Artificial Anant
          </div>
        </div>
      </div>
    );
  }

  const assignedTasks = tasks.filter(t => user.role === 'owner' || t.assigned_staff === user.name);

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      {/* Mandal Branding Header */}
      <header style={{ background: '#1e293b', borderBottom: '1px solid #334155', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, background: '#10b981', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 18 }}>
            MW
          </div>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#f8fafc' }}>Mandal WorkForce Portal</h2>
            <p style={{ fontSize: 12, color: '#10b981', margin: 0, fontWeight: 500 }}>Industrial Manpower Supply & Handover Pipeline</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ background: '#0f172a', padding: '6px 14px', borderRadius: 20, border: '1px solid #334155', display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={14} color="#10b981" />
            <span style={{ fontSize: 13, fontWeight: 600 }}>{user.name}</span>
            <span style={{ fontSize: 11, background: user.role === 'owner' ? '#10b981' : '#3b82f6', color: '#fff', padding: '2px 8px', borderRadius: 10, fontWeight: 500 }}>
              {user.role}
            </span>
          </div>

          <button
            onClick={handleLogout}
            style={{ background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '6px 12px', borderRadius: 8, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div style={{ background: '#1e293b', borderBottom: '1px solid #334155', padding: '0 24px', display: 'flex', gap: 8 }}>
        <button
          onClick={() => setActiveTab('board')}
          style={{ padding: '12px 20px', background: 'transparent', border: 'none', borderBottom: activeTab === 'board' ? '2px solid #10b981' : '2px solid transparent', color: activeTab === 'board' ? '#10b981' : '#94a3b8', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
        >
          Active Handover Tasks ({assignedTasks.length})
        </button>
        <button
          onClick={() => setActiveTab('create')}
          style={{ padding: '12px 20px', background: 'transparent', border: 'none', borderBottom: activeTab === 'create' ? '2px solid #10b981' : '2px solid transparent', color: activeTab === 'create' ? '#10b981' : '#94a3b8', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
        >
          + Naya Task Handover Karo
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          style={{ padding: '12px 20px', background: 'transparent', border: 'none', borderBottom: activeTab === 'settings' ? '2px solid #10b981' : '2px solid transparent', color: activeTab === 'settings' ? '#10b981' : '#94a3b8', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
        >
          Security & Password
        </button>
      </div>

      {/* Main Content Area */}
      <main style={{ flex: 1, padding: 24, maxWidth: 1400, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
        {activeTab === 'board' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 4px 0' }}>Staff Handover & Task Board</h3>
                <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>Aapke ya aapki team ke paas assigned candidate tasks aur unki live history.</p>
              </div>
              <button
                onClick={fetchTasks}
                style={{ background: '#334155', border: 'none', color: '#f8fafc', padding: '8px 14px', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
              >
                <RefreshCw size={14} /> Refresh Board
              </button>
            </div>

            {assignedTasks.length === 0 ? (
              <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 48, textAlign: 'center', color: '#94a3b8' }}>
                <p style={{ fontSize: 16, margin: '0 0 8px 0' }}>Abhi koi active handover task nahi hai.</p>
                <p style={{ fontSize: 13, margin: 0 }}>Upar '+ Naya Task Handover Karo' par click karke naya task assign karein.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 20 }}>
                {assignedTasks.map(task => (
                  <div key={task.id} style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <span style={{ fontSize: 11, background: task.stage === 'assigned' ? 'rgba(59, 130, 246, 0.1)' : task.stage === 'interview' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)', color: task.stage === 'assigned' ? '#3b82f6' : task.stage === 'interview' ? '#f59e0b' : '#10b981', padding: '2px 8px', borderRadius: 6, fontWeight: 600, textTransform: 'uppercase' }}>
                          {task.stage}
                        </span>
                        <h4 style={{ fontSize: 17, fontWeight: 700, margin: '8px 0 2px 0', color: '#f8fafc' }}>{task.candidate_name}</h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#94a3b8' }}>
                          <Phone size={13} /> {task.phone || 'Phone not provided'}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: 12, color: '#cbd5e1', fontWeight: 600, background: '#0f172a', padding: '4px 8px', borderRadius: 6, border: '1px solid #334155' }}>
                          {task.rate || 'Rate not set'}
                        </span>
                      </div>
                    </div>

                    <div style={{ background: '#0f172a', padding: 12, borderRadius: 8, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#94a3b8' }}>Trade / Kaam:</span>
                        <strong style={{ color: '#f8fafc' }}>{task.trade || 'General Labour'}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#94a3b8' }}>Assigned Staff:</span>
                        <strong style={{ color: '#10b981' }}>{task.assigned_staff}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#94a3b8' }}>Kisne Bheja:</span>
                        <span>{task.recruiter}</span>
                      </div>
                      {task.notes && (
                        <div style={{ marginTop: 4, paddingTop: 6, borderTop: '1px solid #1e293b', color: '#cbd5e1', fontSize: 12 }}>
                          📝 {task.notes}
                        </div>
                      )}
                    </div>

                    {/* Stage Update & Handover Actions */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8' }}>Update Stage & Handover:</label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <select
                          defaultValue={task.stage}
                          onChange={e => handleUpdateTaskStage(task.id, e.target.value, task.assigned_staff, `Stage changed to ${e.target.value}`)}
                          style={{ flex: 1, padding: '8px', background: '#0f172a', border: '1px solid #334155', borderRadius: 6, color: '#f8fafc', fontSize: 13, outline: 'none' }}
                        >
                          <option value="assigned">Assigned / New</option>
                          <option value="interview">Interview / Visit</option>
                          <option value="joined">Joined / Working</option>
                          <option value="rejected">Rejected / Left</option>
                        </select>

                        <select
                          defaultValue={task.assigned_staff}
                          onChange={e => handleUpdateTaskStage(task.id, task.stage, e.target.value, `Handed over to ${e.target.value}`)}
                          style={{ flex: 1, padding: '8px', background: '#0f172a', border: '1px solid #334155', borderRadius: 6, color: '#f8fafc', fontSize: 13, outline: 'none' }}
                        >
                          {staffList.map(st => (
                            <option key={st.id} value={st.name}>{st.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* History Audit Trail */}
                    <details style={{ fontSize: 12, color: '#94a3b8', background: '#0f172a', padding: 10, borderRadius: 8, border: '1px solid #1e293b' }}>
                      <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#cbd5e1' }}>
                        View History & Audit Trail ({task.history?.length || 0})
                      </summary>
                      <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 120, overflowY: 'auto' }}>
                        {task.history?.map((h, idx) => (
                          <div key={idx} style={{ fontSize: 11, borderLeft: '2px solid #10b981', paddingLeft: 8 }}>
                            <div style={{ fontWeight: 600, color: '#f8fafc' }}>{h.action} <span style={{ color: '#10b981' }}>({h.by})</span></div>
                            <div style={{ color: '#94a3b8' }}>{h.note} · {new Date(h.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          </div>
                        ))}
                      </div>
                    </details>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'create' && (
          <div style={{ maxWidth: 600, margin: '0 auto', background: '#1e293b', border: '1px solid #334155', borderRadius: 16, padding: 32 }}>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 6px 0' }}>Naya Candidate Handover Task Banayein</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 24px 0' }}>Candidate ko specific staff ko assign karein taaki wo task board par dikhe.</p>

            <form onSubmit={handleCreateTask}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>Candidate Naam</label>
                <input
                  type="text"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="e.g. Raju Patel"
                  required
                  style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: '#f8fafc', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>Mobile Number</label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={e => setNewPhone(e.target.value)}
                  placeholder="e.g. 9825411203"
                  style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: '#f8fafc', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>Trade / Kaam</label>
                  <input
                    type="text"
                    value={newTrade}
                    onChange={e => setNewTrade(e.target.value)}
                    placeholder="e.g. Welder / Fitter"
                    style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: '#f8fafc', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>Rate / Salary</label>
                  <input
                    type="text"
                    value={newRate}
                    onChange={e => setNewRate(e.target.value)}
                    placeholder="e.g. ₹850/din"
                    style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: '#f8fafc', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>Kis Staff ko Handover Karein?</label>
                <select
                  value={newAssigned}
                  onChange={e => setNewAssigned(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: '#f8fafc', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                >
                  {staffList.map(st => (
                    <option key={st.id} value={st.name}>{st.name} ({st.role})</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>Notes / Instructions</label>
                <textarea
                  value={newNotes}
                  onChange={e => setNewNotes(e.target.value)}
                  placeholder="Optional details or instructions for staff..."
                  rows={3}
                  style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: '#f8fafc', fontSize: 14, outline: 'none', boxSizing: 'border-box', resize: 'vertical' }}
                />
              </div>

              <button
                type="submit"
                style={{ width: '100%', padding: '12px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, fontSize: 15, cursor: 'pointer' }}
              >
                Create Handover Task
              </button>
            </form>
          </div>
        )}

        {activeTab === 'settings' && (
          <div style={{ maxWidth: 600, margin: '0 auto', background: '#1e293b', border: '1px solid #334155', borderRadius: 16, padding: 32 }}>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 6px 0' }}>Security & Staff Password Settings</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 24px 0' }}>Apna password update karein ya naye staff member ke liye credentials set karein.</p>

            {pwdMsg && (
              <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', color: '#34d399', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 16, textAlign: 'center' }}>
                {pwdMsg}
              </div>
            )}

            <form onSubmit={handlePasswordChange}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>New Password for {user.name}</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Enter new secure password"
                  required
                  style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: '#f8fafc', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                />
              </div>
              <button
                type="submit"
                style={{ padding: '10px 20px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
              >
                Update Password
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
