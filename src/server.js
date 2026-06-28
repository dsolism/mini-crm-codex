const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;
const databaseDir = path.join(__dirname, '..', 'data');
const databasePath = path.join(databaseDir, 'mini-crm.sqlite');

// Express entiende los cuerpos JSON que envia el frontend.
app.use(express.json());

// Express sirve los archivos estaticos del frontend sin tocar su codigo.
app.use(express.static(path.join(__dirname, '..', 'public')));

// La carpeta data guarda el archivo SQLite dentro del proyecto.
fs.mkdirSync(databaseDir, { recursive: true });

// Esta conexion apunta al archivo fisico de SQLite y sustituye al array en memoria.
const db = new sqlite3.Database(databasePath);

// Estas funciones envuelven sqlite3 con Promises para usar async/await en los endpoints.
function runQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function handleRun(error) {
      if (error) {
        reject(error);
        return;
      }

      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function getQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(row);
    });
  });
}

function allQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(rows);
    });
  });
}

// La tabla se crea al arrancar para que la aplicacion pueda ejecutarse en un proyecto nuevo.
async function initializeDatabase() {
  await runQuery(`
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      source TEXT,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    )
  `);
}

// Convierte los nombres de columnas de SQLite al formato que ya consume el frontend.
function formatLead(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    source: row.source,
    status: row.status,
    createdAt: row.created_at
  };
}

function escapeCsvValue(value) {
  const text = value === null || value === undefined ? '' : String(value);

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function buildLeadsCsv(rows) {
  const headers = ['name', 'email', 'source', 'status', 'created_at'];
  const lines = rows.map((row) => headers.map((header) => escapeCsvValue(row[header])).join(','));

  return [headers.join(','), ...lines].join('\n');
}

// Centraliza los errores inesperados de base de datos para responder de forma consistente.
function handleServerError(res, error) {
  console.error(error);
  return res.status(500).json({
    error: 'Error interno del servidor.'
  });
}

app.get('/', (req, res) => {
  res.send('La API del mini CRM esta funcionando.');
});

app.get('/leads', async (req, res) => {
  try {
    // GET /leads lee todos los leads desde SQLite, ordenados por id.
    const rows = await allQuery('SELECT * FROM leads ORDER BY id ASC');

    return res.json({
      data: rows.map(formatLead)
    });
  } catch (error) {
    return handleServerError(res, error);
  }
});

app.get('/leads/export.csv', async (req, res) => {
  try {
    const rows = await allQuery(
      'SELECT name, email, source, status, created_at FROM leads ORDER BY id ASC'
    );
    const csv = buildLeadsCsv(rows);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="leads.csv"');

    return res.send(csv);
  } catch (error) {
    return handleServerError(res, error);
  }
});

app.post('/leads', async (req, res) => {
  const { name, email, source, status = 'new' } = req.body;

  if (!name || !email) {
    return res.status(400).json({
      error: 'Los campos name y email son obligatorios.'
    });
  }

  try {
    // POST /leads inserta el nuevo lead y deja que SQLite genere el id.
    const createdAt = new Date().toISOString();
    const result = await runQuery(
      'INSERT INTO leads (name, email, source, status, created_at) VALUES (?, ?, ?, ?, ?)',
      [name, email, source || null, status, createdAt]
    );
    const row = await getQuery('SELECT * FROM leads WHERE id = ?', [result.id]);

    return res.status(201).json({
      data: formatLead(row)
    });
  } catch (error) {
    return handleServerError(res, error);
  }
});

app.put('/leads/:id', async (req, res) => {
  const leadId = Number(req.params.id);
  const { name, email, source, status = 'new' } = req.body;

  if (!name || !email) {
    return res.status(400).json({
      error: 'Los campos name y email son obligatorios.'
    });
  }

  try {
    // PUT /leads/:id actualiza el registro existente en SQLite.
    const result = await runQuery(
      'UPDATE leads SET name = ?, email = ?, source = ?, status = ? WHERE id = ?',
      [name, email, source || null, status, leadId]
    );

    if (result.changes === 0) {
      return res.status(404).json({
        error: 'Lead no encontrado.'
      });
    }

    const row = await getQuery('SELECT * FROM leads WHERE id = ?', [leadId]);

    return res.json({
      data: formatLead(row)
    });
  } catch (error) {
    return handleServerError(res, error);
  }
});

app.delete('/leads/:id', async (req, res) => {
  const leadId = Number(req.params.id);

  try {
    // DELETE /leads/:id elimina el registro en SQLite y comprueba si existia.
    const result = await runQuery('DELETE FROM leads WHERE id = ?', [leadId]);

    if (result.changes === 0) {
      return res.status(404).json({
        error: 'Lead no encontrado.'
      });
    }

    return res.status(204).send();
  } catch (error) {
    return handleServerError(res, error);
  }
});

// Primero prepara la base de datos y despues levanta el servidor.
initializeDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`Mini CRM API escuchando en http://localhost:${port}`);
      console.log(`Base de datos SQLite en ${databasePath}`);
    });
  })
  .catch((error) => {
    console.error('No se pudo inicializar la base de datos SQLite.', error);
    process.exit(1);
  });
