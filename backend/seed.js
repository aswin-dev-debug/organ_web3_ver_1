const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const bcrypt = require('bcryptjs');
const path = require('path');

const dbFile = path.join(__dirname, '../db.json');
const adapter = new FileSync(dbFile);
const db = low(adapter);

db.defaults({ users: [], documents: [], notifications: [], campaigns: [] }).write();

const users = db.get('users');

const demoUsers = [
  {
    email: 'donor@example.com',
    password: 'password',
    name: 'John Doe',
    role: 'donor',
    bloodGroup: 'O+',
    isActive: true
  },
  {
    email: 'recipient@example.com',
    password: 'password',
    name: 'Jane Smith',
    role: 'recipient',
    bloodGroup: 'A+',
    organNeeded: 'kidney',
    urgencyLevel: 3,
    isActive: true
  },
  {
    email: 'hospital@example.com',
    password: 'password',
    name: 'City General Hospital',
    role: 'hospital',
    isActive: true
  }
];

(async () => {
  for (const demo of demoUsers) {
    const exists = users.find({ email: demo.email }).value();
    if (!exists) {
      const hashedPassword = await bcrypt.hash(demo.password, 10);
      const id = users.value().length > 0 ? Math.max(...users.value().map(u => u.id || 0)) + 1 : 1;
      users.push({ ...demo, password: hashedPassword, id, createdAt: new Date() }).write();
      console.log(`Seeded user: ${demo.email}`);
    } else {
      console.log(`User already exists: ${demo.email}`);
    }
  }
  console.log('Seeding complete.');
})(); 