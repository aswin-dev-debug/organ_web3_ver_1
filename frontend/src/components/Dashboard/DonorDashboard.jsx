import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import { getLifeLinkRegistryContract } from '../../utils/contract';
import { ethers } from 'ethers';

const DonorDashboard = ({ user }) => {
  const [profile, setProfile] = useState({
    name: user?.name || '',
    bloodGroup: user?.bloodGroup || '',
    organs: [],
    consentStatus: 'pending',
    lastUpdated: new Date().toLocaleDateString()
  });
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const [consentLoading, setConsentLoading] = useState(false);
  const [consentError, setConsentError] = useState('');

  const availableOrgans = [
    'Kidney', 'Liver', 'Heart', 'Lungs', 'Pancreas', 
    'Intestines', 'Eyes', 'Skin', 'Bone Marrow'
  ];

  const handleOrganToggle = (organ) => {
    setProfile(prev => ({
      ...prev,
      organs: prev.organs.includes(organ)
        ? prev.organs.filter(o => o !== organ)
        : [...prev.organs, organ]
    }));
  };

  const handleProfileChange = (field, value) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const handleProfileBlur = async () => {
    setLoading(true);
    setSuccess('');
    try {
      const response = await fetch(`http://localhost:3001/api/auth/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profile.name, bloodGroup: profile.bloodGroup })
      });
      if (response.ok) {
        setSuccess('Profile updated!');
        setTimeout(() => setSuccess(''), 1200);
      }
    } finally {
      setLoading(false);
    }
  };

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

  // Activate Consent logic
  const SEPOLIA_CHAIN_ID = '0xaa36a7'; // Hex for 11155111
  const ensureSepoliaNetwork = async () => {
    if (window.ethereum) {
      const currentChainId = await window.ethereum.request({ method: 'eth_chainId' });
      if (currentChainId !== SEPOLIA_CHAIN_ID) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: SEPOLIA_CHAIN_ID }],
          });
        } catch (switchError) {
          if (switchError.code === 4902) {
            // Sepolia not added, prompt to add
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{
                chainId: SEPOLIA_CHAIN_ID,
                chainName: 'Sepolia Test Network',
                nativeCurrency: { name: 'SepoliaETH', symbol: 'ETH', decimals: 18 },
                rpcUrls: ['https://rpc.sepolia.org'],
                blockExplorerUrls: ['https://sepolia.etherscan.io'],
              }],
            });
          } else {
            throw switchError;
          }
        }
      }
    }
  };

  const handleActivateConsent = async () => {
    setConsentLoading(true);
    setConsentError('');
    try {
      // 1. Update backend (simulate consent hash for demo)
      const consentHash = 'demo-consent-hash';
      await fetch(`http://localhost:3001/api/auth/users/${user.id}/consent`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.token}` },
        body: JSON.stringify({ consentStatus: 'active', consentHash })
      });
      // 2. Update blockchain
      if (window.ethereum) {
        await ensureSepoliaNetwork();
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contract = getLifeLinkRegistryContract(signer);
        await contract.updateConsent(consentHash);
      }
      setProfile(prev => ({ ...prev, consentStatus: 'active', lastUpdated: new Date().toLocaleDateString() }));
    } catch (e) {
      setConsentError('Failed to activate consent: ' + (e.message || 'Unknown error'));
    }
    setConsentLoading(false);
  };

  // Download Donor Card stub
  const handleDownloadDonorCard = () => {
    alert('Download Donor Card: Feature coming soon!');
  };

  // View Consent Document stub
  const handleViewConsentDocument = () => {
    alert('View Consent Document: Feature coming soon!');
  };

  useEffect(() => { fetchNotifications(); }, []);

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>🫀 Donor Dashboard</h1>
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
        <p>Welcome back, {user?.name || 'Donor'}</p>
      </div>

      <div className="dashboard-tabs">
        <button 
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={`tab ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          Profile
        </button>
        <button 
          className={`tab ${activeTab === 'consent' ? 'active' : ''}`}
          onClick={() => setActiveTab('consent')}
        >
          Consent Management
        </button>
        <button 
          className={`tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          History
        </button>
      </div>

      <div className="dashboard-content">
        {activeTab === 'overview' && (
          <div className="overview-section">
            <div className="stats-grid">
              <div className="stat-card">
                <h3>Pledged Organs</h3>
                <p className="stat-number">{profile.organs.length}</p>
                <p className="stat-label">Active pledges</p>
              </div>
              <div className="stat-card">
                <h3>Consent Status</h3>
                <p className={`stat-status ${profile.consentStatus}`}>
                  {profile.consentStatus.toUpperCase()}
                </p>
                <p className="stat-label">Legal consent</p>
              </div>
              <div className="stat-card">
                <h3>Registration Date</h3>
                <p className="stat-date">{profile.lastUpdated}</p>
                <p className="stat-label">Member since</p>
              </div>
            </div>

            <div className="quick-actions">
              <h3>Quick Actions</h3>
              <div className="action-buttons">
                <button className="action-btn primary" onClick={() => alert('Update Organ Pledges: Feature coming soon!')}>
                  Update Organ Pledges
                </button>
                <button className="action-btn secondary" onClick={handleDownloadDonorCard}>
                  Download Donor Card
                </button>
                <button className="action-btn tertiary" onClick={handleViewConsentDocument}>
                  View Consent Document
                </button>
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
                <input 
                  type="text" 
                  value={profile.name}
                  onChange={e => handleProfileChange('name', e.target.value)}
                  onBlur={handleProfileBlur}
                  disabled={loading}
                />
              </div>
              <div className="form-group">
                <label>Blood Group</label>
                <select 
                  value={profile.bloodGroup}
                  onChange={e => handleProfileChange('bloodGroup', e.target.value)}
                  onBlur={handleProfileBlur}
                  disabled={loading}
                >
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
            </div>

            <h3>Organ Pledges</h3>
            <div className="organs-grid">
              {availableOrgans.map(organ => (
                <div 
                  key={organ} 
                  className={`organ-card ${profile.organs.includes(organ) ? 'selected' : ''}`}
                  onClick={() => handleOrganToggle(organ)}
                >
                  <span className="organ-icon">🫀</span>
                  <span className="organ-name">{organ}</span>
                  {profile.organs.includes(organ) && (
                    <span className="checkmark">✓</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'consent' && (
          <div className="consent-section">
            <h3>Consent Management</h3>
            <div className="consent-status">
              <p>Current Status: <span className={`status ${profile.consentStatus}`}>
                {profile.consentStatus.toUpperCase()}
              </span></p>
              <p>Last Updated: {profile.lastUpdated}</p>
            </div>

            <div className="consent-actions">
              <button 
                className="consent-btn primary"
                onClick={handleActivateConsent}
                disabled={loading || consentLoading || profile.consentStatus === 'active'}
              >
                {consentLoading ? 'Activating...' : 'Activate Consent'}
              </button>
              <button className="consent-btn secondary">
                Download Consent Form
              </button>
              <button className="consent-btn tertiary">
                View Legal Terms
              </button>
            </div>

            <div className="consent-info">
              <h4>What this means:</h4>
              <ul>
                <li>Your consent is stored securely on the blockchain</li>
                <li>You can update or revoke consent at any time</li>
                <li>Hospitals can verify your consent instantly</li>
                <li>Your privacy is protected throughout the process</li>
              </ul>
            </div>
            {consentError && <div style={{color:'red',marginTop:8}}>{consentError}</div>}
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
                  <p>Updated personal information and organ pledges</p>
                  <span className="history-date">{profile.lastUpdated}</span>
                </div>
              </div>
              <div className="history-item">
                <div className="history-icon">🔐</div>
                <div className="history-content">
                  <h4>Consent Activated</h4>
                  <p>Legal consent for organ donation activated</p>
                  <span className="history-date">2024-01-15</span>
                </div>
              </div>
              <div className="history-item">
                <div className="history-icon">✅</div>
                <div className="history-content">
                  <h4>Registration Complete</h4>
                  <p>Successfully registered as an organ donor</p>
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

export default DonorDashboard; 