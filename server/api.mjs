import mysql from 'mysql2/promise';
import crypto from 'node:crypto';

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'mysql',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'app',
  password: process.env.DB_PASSWORD || 'MySQL_INUl7swWvfBWNinFybRqn3xsSvhfPhVd',
  database: process.env.DB_NAME || 'app',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  allowPublicKeyRetrieval: true,
});

async function ensureTables() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS mandal_portal_staff (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(128) NOT NULL,
        username VARCHAR(64) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(32) DEFAULT 'staff',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS mandal_portal_tasks (
        id VARCHAR(64) PRIMARY KEY,
        candidate_name VARCHAR(255) NOT NULL,
        phone VARCHAR(32),
        trade VARCHAR(128),
        recruiter VARCHAR(128),
        assigned_staff VARCHAR(128) NOT NULL,
        stage VARCHAR(64) DEFAULT 'assigned',
        rate VARCHAR(64),
        notes TEXT,
        history_json JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    const [rows] = await pool.query('SELECT id FROM mandal_portal_staff WHERE username = ?', ['admin']);
    if (rows.length === 0) {
      const hash = crypto.createHash('sha256').update('admin123').digest('hex');
      await pool.query(
        'INSERT INTO mandal_portal_staff (id, name, username, password_hash, role) VALUES (?, ?, ?, ?, ?)',
        ['st-admin', 'Artificial Anant', 'admin', hash, 'owner']
      );
    }
  } catch (err) {
    console.error('Ensure tables error:', err);
  }
}

ensureTables();

export function createPortalApiMiddleware() {
  let tablesEnsured = false;
  return async function portalApiMiddleware(req, res, next) {
    if (!tablesEnsured) {
      await ensureTables();
      tablesEnsured = true;
    }

    const pathname = (req.url || '').split('?')[0];

    const sendJson = (status, payload) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.end(JSON.stringify(payload));
    };

    if (req.method === 'OPTIONS') {
      sendJson(204, {});
      return;
    }

    const readBody = () => new Promise((resolve) => {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        try { resolve(JSON.parse(body || '{}')); }
        catch { resolve({}); }
      });
    });

    if (pathname === '/api/login' && req.method === 'POST') {
      const { username, password } = await readBody();
      const hash = crypto.createHash('sha256').update(password || '').digest('hex');
      try {
        const [rows] = await pool.query('SELECT * FROM mandal_portal_staff WHERE username = ? AND password_hash = ?', [username, hash]);
        if (rows.length > 0) {
          const user = rows[0];
          sendJson(200, { ok: true, user: { id: user.id, name: user.name, username: user.username, role: user.role } });
        } else {
          sendJson(401, { ok: false, error: 'Galat username ya password' });
        }
      } catch (err) {
        sendJson(500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/staff' && req.method === 'GET') {
      try {
        const [rows] = await pool.query('SELECT id, name, username, role FROM mandal_portal_staff');
        sendJson(200, { ok: true, staff: rows });
      } catch (err) {
        sendJson(500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/staff/password' && req.method === 'POST') {
      const { username, newPassword } = await readBody();
      const hash = crypto.createHash('sha256').update(newPassword || '').digest('hex');
      try {
        await pool.query('UPDATE mandal_portal_staff SET password_hash = ? WHERE username = ?', [hash, username]);
        sendJson(200, { ok: true, message: 'Password update ho gaya' });
      } catch (err) {
        sendJson(500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/staff/add' && req.method === 'POST') {
      const { name, username, password, role } = await readBody();
      const hash = crypto.createHash('sha256').update(password || '1234').digest('hex');
      const id = `st-${Date.now()}`;
      try {
        await pool.query('INSERT INTO mandal_portal_staff (id, name, username, password_hash, role) VALUES (?, ?, ?, ?, ?)', [id, name, username, hash, role || 'staff']);
        sendJson(201, { ok: true, message: 'Naya staff add ho gaya' });
      } catch (err) {
        sendJson(500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/tasks' && req.method === 'GET') {
      try {
        const [rows] = await pool.query('SELECT * FROM mandal_portal_tasks ORDER BY created_at DESC');
        const tasks = rows.map(r => ({
          ...r,
          history: typeof r.history_json === 'object' ? r.history_json : JSON.parse(r.history_json || '[]')
        }));
        sendJson(200, { ok: true, tasks });
      } catch (err) {
        sendJson(500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === '/api/tasks' && req.method === 'POST') {
      const body = await readBody();
      const now = new Date().toISOString();
      const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const candidateName = body.candidateName || body.name || 'Unknown Candidate';
      const phone = body.phone || body.number || '';
      const trade = body.trade || '';
      const recruiter = body.recruiter || 'Artificial Anant';
      const assignedStaff = body.assignedStaff || body.handoverTo || 'Artificial Anant';
      const rate = body.rate || '';
      const notes = body.notes || '';
      const history = [{ at: now, by: recruiter, action: 'Handover assigned', note: 'Naya task handover hua' }];

      try {
        await pool.query(
          'INSERT INTO mandal_portal_tasks (id, candidate_name, phone, trade, recruiter, assigned_staff, stage, rate, notes, history_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [id, candidateName, phone, trade, recruiter, assignedStaff, 'assigned', rate, notes, JSON.stringify(history)]
        );
        sendJson(201, { ok: true, message: 'Task handover created', id });
      } catch (err) {
        sendJson(500, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname.startsWith('/api/tasks/') && req.method === 'PUT') {
      const taskId = pathname.split('/')[3];
      const body = await readBody();
      const now = new Date().toISOString();

      try {
        const [rows] = await pool.query('SELECT * FROM mandal_portal_tasks WHERE id = ?', [taskId]);
        if (rows.length === 0) {
          sendJson(404, { ok: false, error: 'Task nahi mila' });
          return;
        }
        const task = rows[0];
        const history = typeof task.history_json === 'object' ? task.history_json : JSON.parse(task.history_json || '[]');
        
        const newStage = body.stage || task.stage;
        const newStaff = body.assignedStaff || task.assigned_staff;
        const note = body.note || body.notes || 'Status update';

        history.unshift({ at: now, by: body.updatedBy || 'Staff', action: `Moved to ${newStage}`, note });

        await pool.query(
          'UPDATE mandal_portal_tasks SET stage = ?, assigned_staff = ?, notes = ?, history_json = ? WHERE id = ?',
          [newStage, newStaff, body.notes !== undefined ? body.notes : task.notes, JSON.stringify(history), taskId]
        );
        sendJson(200, { ok: true, message: 'Task updated successfully' });
      } catch (err) {
        sendJson(500, { ok: false, error: err.message });
      }
      return;
    }

    if (typeof next === 'function') next();
  };
}
