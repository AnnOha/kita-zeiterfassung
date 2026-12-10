import { createServer } from 'node:http';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db.js';
import { listUsers } from './store/users.js';

const { state, port, dbPath, publicDir } = loadConfig();
const db = openDatabase(dbPath);
const lan = process.argv.includes('--lan');
const server = createServer(createApp({ db, state, publicDir }));

server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  const actualPort = server.address().port;
  console.log(`Zeiterfassung läuft auf http://localhost:${actualPort}`);
  if (lan) console.log(`Im WLAN erreichbar unter http://<IP-Adresse dieses PCs>:${actualPort}`);
  if (listUsers(db).length === 0) {
    console.log('Noch keine Konten vorhanden. Erstes Leitungs-Konto anlegen: npm run setup');
  }
});
