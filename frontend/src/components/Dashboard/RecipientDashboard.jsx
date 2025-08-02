import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import { getLifeLinkRegistryContract } from '../../utils/contract';
import { ethers } from 'ethers';

const RecipientDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [profile, setProfile] = useState({
    name: user?.name || '',
    bloodGroup: user?.bloodGroup || '',
    organNeeded: user?.organNeeded || '',
    urgencyLevel: user?.urgencyLevel || 1,
    matchStatus: 'pending',
    lastUpdated: new Date().toLocaleDateString()
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [matches, setMatches] = useState([]);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);

  const fetchNotifications = () => {
    setNotifLoading(true);
    fetch('http://localhost:3001/api/auth/notifications', {
      headers: { 'Authorization': `Bearer ${user.token}` }
    })
      .then(res => res.json())
      .then(data => {
        setNotifications(data.notifications || []);
        setNotifLoading(false);
      })
      .catch(() => setNotifLoading(false));
  };

  useEffect(() => { fetchNotifications(); }, []);

  useEffect(() => {
    if (activeTab === 'match') {
      setMatchLoading(true);
      setMatchError('');
      fetch('http://localhost:3001/api/auth/match', {
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      })
        .then(res => res.json())
        .then(data => {
          setMatches(data.matches || []);
          setMatchLoading(false);
        })
        .catch(() => {
          setMatchError('Failed to fetch matches');
          setMatchLoading(false);
        });
    }
    // eslint-disable-next-line
  }, [activeTab]);

  const handleProfileChange = (field, value) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  // Example stub for future blockchain logging on profile update
  const handleProfileBlur = async () => {
    setLoading(true);
    setSuccess('');
    try {
      const response = await fetch(`http://localhost:3001/api/auth/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profile.name,
          bloodGroup: profile.bloodGroup,
          organNeeded: profile.organNeeded,
          urgencyLevel: profile.urgencyLevel
        })
      });
      if (response.ok) {
        setSuccess('Profile updated!');
        setTimeout(() => setSuccess(''), 1200);
        // Blockchain logging (stub: log update with name)
        if (window.ethereum) {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const signer = await provider.getSigner();
          const contract = getLifeLinkRegistryContract(signer);
          await contract.updateConsent(`recipient-profile-${profile.name}`);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>🫁 Recipient Dashboard</h1>
        <div style={{ position: 'relative' }}>
          <button className="notif-bell" onClick={() => setNotifOpen(!notifOpen)}>
            🔔
            {notifications.filter(n => !n.read).length > 0 && (
              <span className="notif-count">{notifications.filter(n => !n.read).length}</span>
            )}
          </button>
          {notifOpen && (
            <div className="notif-dropdown">
              <h4>Notifications</h4>
              {notifLoading && <p>Loading...</p>}
              {notifications.length === 0 && <p>No notifications</p>}
              <ul>
                {notifications.map(n => (
                  <li key={n.id} style={{ fontWeight: n.read ? 'normal' : 'bold' }}>
                    {n.message} <span style={{ fontSize: '0.8em', color: '#888' }}>{new Date(n.createdAt).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <p>Welcome, {profile.name || 'Recipient'}!</p>
      </div>
      <div className="dashboard-tabs">
        <button className={`tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>Overview</button>
        <button className={`tab ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>Profile</button>
        <button className={`tab ${activeTab === 'match' ? 'active' : ''}`} onClick={() => setActiveTab('match')}>Match Status</button>
        <button className={`tab ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>History</button>
      </div>
      <div className="dashboard-content">
        {activeTab === 'overview' && (
          <div className="overview-section">
            <div className="stats-grid">
              <div className="stat-card">
                <h3>Organ Needed</h3>
                <p className="stat-number">{profile.organNeeded || '-'}</p>
                <p className="stat-label">Requested</p>
              </div>
              <div className="stat-card">
                <h3>Urgency Level</h3>
                <p className="stat-number">{profile.urgencyLevel}</p>
                <p className="stat-label">1 (Low) - 5 (High)</p>
              </div>
              <div className="stat-card">
                <h3>Match Status</h3>
                <p className={`stat-status ${profile.matchStatus}`}>{profile.matchStatus.toUpperCase()}</p>
                <p className="stat-label">Current status</p>
              </div>
            </div>
          </div>
        )}
        {activeTab === 'profile' && (
          <div className="profile-section">
            <h3>Personal Information</h3>
            {success && <div className="success-message">{success}</div>}
            <div className="profile-form">
              <div className="form-group">
                <label>Full Name</label>
                <input type="text" value={profile.name} onChange={e => handleProfileChange('name', e.target.value)} onBlur={handleProfileBlur} disabled={loading} />
              </div>
              <div className="form-group">
                <label>Blood Group</label>
                <select value={profile.bloodGroup} onChange={e => handleProfileChange('bloodGroup', e.target.value)} onBlur={handleProfileBlur} disabled={loading}>
                  <option value="">Select Blood Group</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>
              <div className="form-group">
                <label>Organ Needed</label>
                <input type="text" value={profile.organNeeded} onChange={e => handleProfileChange('organNeeded', e.target.value)} onBlur={handleProfileBlur} disabled={loading} />
              </div>
              <div className="form-group">
                <label>Urgency Level</label>
                <select value={profile.urgencyLevel} onChange={e => handleProfileChange('urgencyLevel', e.target.value)} onBlur={handleProfileBlur} disabled={loading}>
                  <option value={1}>1 (Low)</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                  <option value={4}>4</option>
                  <option value={5}>5 (High)</option>
                </select>
              </div>
            </div>
          </div>
        )}
        {activeTab === 'match' && (
          <div className="consent-section">
            <h3>Match Status</h3>
            <div className="consent-status">
              <p>Current Status: <span className={`status ${profile.matchStatus}`}>{profile.matchStatus.toUpperCase()}</span></p>
              <p>Last Updated: {profile.lastUpdated}</p>
            </div>
            <div className="consent-info">
              <h4>Matching Donors:</h4>
              {matchLoading && <p>Loading matches...</p>}
              {matchError && <p style={{color: 'red'}}>{matchError}</p>}
              {(!matchLoading && matches.length === 0) && <p>No matching donors found yet.</p>}
              <ul>
                {matches.map(donor => (
                  <li key={donor.id}>
                    <strong>{donor.name}</strong> (Blood Group: {donor.bloodGroup})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {activeTab === 'history' && (
          <div className="history-section">
            <h3>Activity History</h3>
            <div className="history-list">
              <div className="history-item">
                <div className="history-icon">📝</div>
                <div className="history-content">
                  <h4>Profile Updated</h4>
                  <p>Updated personal and request information</p>
                  <span className="history-date">{profile.lastUpdated}</span>
                </div>
              </div>
              <div className="history-item">
                <div className="history-icon">🔍</div>
                <div className="history-content">
                  <h4>Match Search Started</h4>
                  <p>System is searching for compatible donors</p>
                  <span className="history-date">2024-01-15</span>
                </div>
              </div>
              <div className="history-item">
                <div className="history-icon">✅</div>
                <div className="history-content">
                  <h4>Registration Complete</h4>
                  <p>Successfully registered as a recipient</p>
                  <span className="history-date">2024-01-10</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecipientDashboard; 