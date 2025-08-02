const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const router = express.Router();
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const dbFile = path.join(__dirname, '../../db.json');
const adapter = new FileSync(dbFile);
const db = low(adapter);

// Initialize DB with defaults if empty
function initDB() {
  db.defaults({ users: [], documents: [], notifications: [], campaigns: [] }).write();
}
initDB();

// Helper to get fresh data
function getData() {
  return db.getState();
}

// Mock user database (replace with actual database)
// const users = [
//   {
//     id: 1,
//     email: 'donor@example.com',
//     password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
//     role: 'donor',
//     name: 'John Doe',
//     bloodGroup: 'O+',
//     isActive: true
//   },
//   {
//     id: 2,
//     email: 'recipient@example.com',
//     password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
//     role: 'recipient',
//     name: 'Jane Smith',
//     bloodGroup: 'A+',
//     organNeeded: 'kidney',
//     urgencyLevel: 3,
//     isActive: true
//   },
//   {
//     id: 3,
//     email: 'hospital@example.com',
//     password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
//     role: 'hospital',
//     name: 'City General Hospital',
//     isActive: true
//   }
// ];

// In-memory document storage (for demo)
// const documents = [];
const upload = multer({ storage: multer.memoryStorage() });

// In-memory notifications
// const notifications = [];

// In-memory campaigns/events
// const campaigns = [];

// JWT Secret (use environment variable in production)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Login route
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    // Validate input
    if (!email || !password || !role) {
      return res.status(400).json({ 
        error: 'Email, password, and role are required' 
      });
    }

    // Find user
    const users = getData();
    const user = users.users.find(u => u.email === email && u.role === role);
    if (!user) {
      return res.status(401).json({ 
        error: 'Invalid credentials' 
      });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ 
        error: 'Invalid credentials' 
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ 
        error: 'Account is deactivated' 
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email, 
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Return user data (without password) and token
    const { password: _, ...userData } = user;
    res.json({
      message: 'Login successful',
      user: userData,
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      error: 'Internal server error' 
    });
  }
});

// Register route
router.post('/register', async (req, res) => {
  try {
    const { 
      email, 
      password, 
      name, 
      role, 
      bloodGroup, 
      organNeeded, 
      urgencyLevel 
    } = req.body;

    // Validate input
    if (!email || !password || !name || !role) {
      return res.status(400).json({ 
        error: 'Email, password, name, and role are required' 
      });
    }

    // Check if user already exists
    const users = getData();
    const existingUser = users.users.find(u => u.email === email);
    if (existingUser) {
      return res.status(400).json({ 
        error: 'User already exists' 
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user object
    const newUser = {
      id: users.users.length + 1,
      email,
      password: hashedPassword,
      name,
      role,
      isActive: true,
      createdAt: new Date()
    };
    if (role === 'donor' || role === 'recipient') {
      newUser.bloodGroup = bloodGroup || '';
    }
    if (role === 'recipient') {
      newUser.organNeeded = organNeeded || '';
      newUser.urgencyLevel = urgencyLevel || 1;
    }
    users.users.push(newUser);
    db.write();

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: newUser.id, 
        email: newUser.email, 
        role: newUser.role 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Return user data (without password) and token
    const { password: _, ...userData } = newUser;
    res.status(201).json({
      message: 'Registration successful',
      user: userData,
      token
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      error: 'Internal server error' 
    });
  }
});

// Verify token middleware
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required' 
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ 
      error: 'Invalid token' 
    });
  }
};

// Protected route example
router.get('/profile', verifyToken, async (req, res) => {
  const users = getData();
  const user = users.users.find(u => u.id === req.user.userId);
  if (!user) {
    return res.status(404).json({ 
      error: 'User not found' 
    });
  }

  const { password: _, ...userData } = user;
  res.json({ user: userData });
});

// Get user profile
router.get('/users/:id', async (req, res) => {
  const users = getData();
  const userId = parseInt(req.params.id, 10);
  const user = users.users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  const { password, ...userData } = user;
  res.json(userData);
});

// Update user profile
router.put('/users/:id', async (req, res) => {
  const users = getData();
  const userId = parseInt(req.params.id, 10);
  const user = users.users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  const { name, bloodGroup, organNeeded, urgencyLevel } = req.body;
  if (name !== undefined) user.name = name;
  if (bloodGroup !== undefined) user.bloodGroup = bloodGroup;
  if (organNeeded !== undefined) user.organNeeded = organNeeded;
  if (urgencyLevel !== undefined) user.urgencyLevel = urgencyLevel;
  user.updatedAt = new Date();
  const { password, ...userData } = user;
  db.write();
  res.json({ message: 'Profile updated', user: userData });
});

// Add consent activation endpoint
router.put('/users/:id/consent', verifyToken, async (req, res) => {
  const users = getData();
  const userId = parseInt(req.params.id, 10);
  const user = users.users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  const { consentStatus, consentHash } = req.body;
  user.consentStatus = consentStatus || 'active';
  user.consentHash = consentHash || '';
  user.updatedAt = new Date();
  db.write();
  res.json({ message: 'Consent updated', user });
});

// Upload a document (hospital)
router.post('/documents/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const { originalname, buffer, mimetype } = req.file;
  const { userId, patientId, description } = req.body;
  const documents = getData();
  const doc = {
    id: documents.documents.length + 1,
    userId,
    patientId,
    description,
    filename: originalname,
    mimetype,
    size: buffer.length,
    uploadedAt: new Date(),
    status: 'pending', // <-- set status
  };
  documents.documents.push(doc);
  db.write();
  res.json({ message: 'Document uploaded', document: doc });
});

// List all documents (hospital)
router.get('/documents', async (req, res) => {
  const documents = getData();
  res.json(documents.documents);
});

// List all documents (admin moderation)
router.get('/documents/all', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const documents = getData();
  console.log('Admin documents:', documents.documents); // Debug log
  res.json(documents.documents);
});

// Approve or reject a document (admin moderation)
router.put('/documents/:id/verify', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const documents = getData();
  const docId = parseInt(req.params.id, 10);
  const { status } = req.body; // 'approved' or 'rejected'
  const doc = documents.documents.find(d => d.id === docId);
  if (!doc) return res.status(404).json({ error: 'Document not found' });
  if (!['approved', 'rejected', 'pending'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  doc.status = status;
  db.write();
  res.json({ message: `Document ${status}`, document: doc });
});

// Organ matching endpoint
router.get('/match', verifyToken, async (req, res) => {
  const { role, userId } = req.user;
  let matches = [];

  if (role === 'recipient') {
    // Find this recipient
    const users = getData();
    const recipient = users.users.find(u => u.id === userId && u.role === 'recipient');
    if (!recipient) {
      return res.status(404).json({ error: 'Recipient not found' });
    }
    // Find matching donors
    matches = users.users.filter(u =>
      u.role === 'donor' &&
      u.bloodGroup === recipient.bloodGroup &&
      u.isActive
    );
    return res.json({ matches });
  } else if (role === 'hospital') {
    // Hospital can view all recipient-donor matches
    const users = getData();
    const recipients = users.users.filter(u => u.role === 'recipient' && u.isActive);
    matches = recipients.map(recipient => ({
      recipient,
      donors: users.users.filter(u =>
        u.role === 'donor' &&
        u.bloodGroup === recipient.bloodGroup &&
        u.isActive
      )
    }));
    return res.json({ matches });
  } else {
    return res.status(403).json({ error: 'Access denied' });
  }
});

// Send notification (any role)
router.post('/notifications', verifyToken, async (req, res) => {
  const { userId, role } = req.user;
  const { toUserId, message, type } = req.body;
  if (!toUserId || !message) {
    return res.status(400).json({ error: 'toUserId and message required' });
  }
  const notifications = getData();
  const notif = {
    id: notifications.notifications.length + 1,
    toUserId,
    fromUserId: userId,
    type: type || 'info',
    message,
    createdAt: new Date(),
    read: false
  };
  notifications.notifications.push(notif);
  db.write();
  res.json({ message: 'Notification sent', notification: notif });
});

// Get notifications for current user
router.get('/notifications', verifyToken, async (req, res) => {
  const { userId } = req.user;
  const notifications = getData();
  const userNotifs = notifications.notifications.filter(n => n.toUserId == userId);
  res.json({ notifications: userNotifs });
});

// Analytics endpoint (admin)
router.get('/analytics', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const users = getData();
  const totalDonors = users.users.filter(u => u.role === 'donor').length;
  const totalRecipients = users.users.filter(u => u.role === 'recipient').length;
  const totalHospitals = users.users.filter(u => u.role === 'hospital').length;
  const totalDocuments = users.documents.length;
  // Matches by blood group
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const matchesByBloodGroup = bloodGroups.map(bg => ({
    bloodGroup: bg,
    donors: users.users.filter(u => u.role === 'donor' && u.bloodGroup === bg).length,
    recipients: users.users.filter(u => u.role === 'recipient' && u.bloodGroup === bg).length
  }));
  res.json({
    totalDonors,
    totalRecipients,
    totalHospitals,
    totalDocuments,
    matchesByBloodGroup
  });
});

// List all campaigns (public)
router.get('/campaigns', async (req, res) => {
  const campaigns = getData();
  res.json({ campaigns: campaigns.campaigns });
});

// Create campaign (admin only)
router.post('/campaigns', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const { title, description, date } = req.body;
  if (!title || !description) return res.status(400).json({ error: 'Title and description required' });
  const campaigns = getData();
  const campaign = {
    id: campaigns.campaigns.length + 1,
    title,
    description,
    date: date || new Date(),
    createdAt: new Date()
  };
  campaigns.campaigns.push(campaign);
  db.write();
  res.json({ message: 'Campaign created', campaign });
});

// Update campaign (admin only)
router.put('/campaigns/:id', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const id = parseInt(req.params.id, 10);
  const campaigns = getData();
  const campaign = campaigns.campaigns.find(c => c.id === id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  const { title, description, date } = req.body;
  if (title) campaign.title = title;
  if (description) campaign.description = description;
  if (date) campaign.date = date;
  db.write();
  res.json({ message: 'Campaign updated', campaign });
});

// Delete campaign (admin only)
router.delete('/campaigns/:id', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  const id = parseInt(req.params.id, 10);
  const campaigns = getData();
  const idx = campaigns.campaigns.findIndex(c => c.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Campaign not found' });
  campaigns.campaigns.splice(idx, 1);
  db.write();
  res.json({ message: 'Campaign deleted' });
});

module.exports = router; 