import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import { getLifeLinkRegistryContract } from '../../utils/contract';
import { ethers } from 'ethers';

const SEPOLIA_CHAIN_ID = '0xaa36a7';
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

const AdminDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('users');
  const [profile, setProfile] = useState({
    name: user?.name || '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');
  const [campaigns, setCampaigns] = useState([]);
  const [campaignLoading, setCampaignLoading] = useState(false);
  const [campaignError, setCampaignError] = useState('');
  const [newCampaign, setNewCampaign] = useState({ title: '', description: '', date: '' });
  const [editCampaign, setEditCampaign] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState('');
  const [blockchainMatchCount, setBlockchainMatchCount] = useState(null);
  const [blockchainLoading, setBlockchainLoading] = useState(false);

  const fetchCampaigns = () => {
    setCampaignLoading(true);
    fetch('http://localhost:3001/api/auth/campaigns')
      .then(res => res.json())
      .then(data => {
        setCampaigns(data.campaigns || []);
        setCampaignLoading(false);
      })
      .catch(() => {
        setCampaignError('Failed to fetch campaigns');
        setCampaignLoading(false);
      });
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

  const fetchDocuments = () => {
    setDocLoading(true);
    fetch('http://localhost:3001/api/auth/documents/all', {
      headers: { 'Authorization': `Bearer ${user.token}` }
    })
      .then(res => res.json())
      .then(data => {
        setDocuments(Array.isArray(data) ? data : []);
        setDocLoading(false);
        if (!Array.isArray(data) && data && data.error) {
          setDocError(data.error);
        }
      })
      .catch(() => {
        setDocError('Failed to fetch documents');
        setDocLoading(false);
      });
  };

  const handleDocStatus = async (docId, status) => {
    setLoading(true);
    setDocError('');
    try {
      const response = await fetch(`http://localhost:3001/api/auth/documents/${docId}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({ status })
      });
      if (!response.ok) throw new Error('Failed to update document status');
      // Blockchain logging
      try {
        await ensureSepoliaNetwork();
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contract = getLifeLinkRegistryContract(signer);
        // Hash moderation details: docId-status-adminId
        const moderationHash = ethers.keccak256(
          ethers.toUtf8Bytes(`${docId}-${status}-${user.id}`)
        );
        const tx = await contract.updateConsent(moderationHash);
        await tx.wait();
        console.log('Document moderation logged to blockchain');
      } catch (err) {
        console.error('Blockchain logging failed:', err);
      }
      fetchDocuments();
    } catch (err) {
      setDocError('Failed to update document status');
    } finally {
      setLoading(false);
    }
  };

  const fetchBlockchainMatchCount = async () => {
    setBlockchainLoading(true);
    try {
      if (!getLifeLinkRegistryContract) throw new Error('Contract ABI not loaded');
      // Use a public provider (e.g., MetaMask or localhost)
      const provider = new ethers.BrowserProvider(window.ethereum || 'http://localhost:8545');
      const contract = getLifeLinkRegistryContract(provider);
      // Example: fetch past OrganMatchLogged events
      const events = await contract.queryFilter(contract.filters.OrganMatchLogged());
      setBlockchainMatchCount(events.length);
    } catch (e) {
      setBlockchainMatchCount('Error: ' + (e.message || 'Failed to load contract ABI or fetch events'));
    }
    setBlockchainLoading(false);
  };

  useEffect(() => {
    if (activeTab === 'analytics') {
      setAnalyticsLoading(true);
      setAnalyticsError('');
      fetch('http://localhost:3001/api/auth/analytics', {
        headers: { 'Authorization': `Bearer ${user.token}` }
      })
        .then(res => res.json())
        .then(data => {
          setAnalytics(data);
          setAnalyticsLoading(false);
        })
        .catch(() => {
          setAnalyticsError('Failed to fetch analytics');
          setAnalyticsLoading(false);
        });
    }
    if (activeTab === 'campaigns') fetchCampaigns();
    if (activeTab === 'notifications') fetchNotifications();
    if (activeTab === 'doc-moderation') fetchDocuments();
    // eslint-disable-next-line
  }, [activeTab]);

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
        body: JSON.stringify({ name: profile.name })
      });
      if (response.ok) {
        setSuccess('Profile updated!');
        setTimeout(() => setSuccess(''), 1200);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCampaignChange = (field, value) => {
    if (editCampaign) {
      setEditCampaign(prev => ({ ...prev, [field]: value }));
    } else {
      setNewCampaign(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleCampaignSubmit = (e) => {
    e.preventDefault();
    const method = editCampaign ? 'PUT' : 'POST';
    const url = editCampaign ? `http://localhost:3001/api/auth/campaigns/${editCampaign.id}` : 'http://localhost:3001/api/auth/campaigns';
    fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${user.token}`
      },
      body: JSON.stringify(editCampaign || newCampaign)
    })
      .then(res => res.json())
      .then(() => {
        setNewCampaign({ title: '', description: '', date: '' });
        setEditCampaign(null);
        fetchCampaigns();
      });
  };

  const handleEdit = (c) => setEditCampaign(c);
  const handleDelete = (id) => {
    fetch(`http://localhost:3001/api/auth/campaigns/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${user.token}` }
    })
      .then(() => fetchCampaigns());
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>🛡️ Admin Dashboard</h1>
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
        <p>Welcome, {profile.name || 'Admin'}!</p>
      </div>
      <div className="dashboard-tabs">
        <button className={`tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>User Moderation</button>
        <button className={`tab ${activeTab === 'hospitals' ? 'active' : ''}`} onClick={() => setActiveTab('hospitals')}>Hospital Verification</button>
        <button className={`tab ${activeTab === 'content' ? 'active' : ''}`} onClick={() => setActiveTab('content')}>Content Management</button>
        <button className={`tab ${activeTab === 'analytics' ? 'active' : ''}`} onClick={() => setActiveTab('analytics')}>Analytics</button>
        <button className={`tab ${activeTab === 'campaigns' ? 'active' : ''}`} onClick={() => setActiveTab('campaigns')}>Campaigns</button>
        <button className={`tab ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>Profile</button>
        <button className={`tab ${activeTab === 'doc-moderation' ? 'active' : ''}`} onClick={() => setActiveTab('doc-moderation')}>Document Moderation</button>
      </div>
      <div className="dashboard-content">
        {activeTab === 'users' && (
          <div className="overview-section">
            <h3>User Moderation</h3>
            <p>View, approve, or block users. (Feature coming soon)</p>
          </div>
        )}
        {activeTab === 'hospitals' && (
          <div className="profile-section">
            <h3>Hospital Verification</h3>
            <p>Verify hospital registrations and KYC. (Feature coming soon)</p>
          </div>
        )}
        {activeTab === 'content' && (
          <div className="consent-section">
            <h3>Content Management</h3>
            <p>Manage FAQs, campaigns, and announcements. (Feature coming soon)</p>
          </div>
        )}
        {activeTab === 'analytics' && (
          <div className="analytics-section">
            <h3>Platform Analytics</h3>
            {analyticsLoading && <p>Loading analytics...</p>}
            {analyticsError && <p style={{color: 'red'}}>{analyticsError}</p>}
            {(!analyticsLoading && !analyticsError && !analytics) && (
              <p>Analytics are not available or not updated yet.</p>
            )}
            {analytics && (
              <>
                <div className="stats-grid">
                  <div className="stat-card">
                    <h3>Total Donors</h3>
                    <p className="stat-number">{analytics.totalDonors}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Total Recipients</h3>
                    <p className="stat-number">{analytics.totalRecipients}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Total Hospitals</h3>
                    <p className="stat-number">{analytics.totalHospitals}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Total Documents</h3>
                    <p className="stat-number">{analytics.totalDocuments}</p>
                  </div>
                </div>
                <div style={{marginTop: '2rem'}}>
                  <h4>Matches by Blood Group</h4>
                  <table style={{width: '100%', borderCollapse: 'collapse', color: '#2c3e50'}}>
                    <thead>
                      <tr>
                        <th style={{textAlign: 'left', borderBottom: '1px solid #eee', color: '#2c3e50'}}>Blood Group</th>
                        <th style={{textAlign: 'left', borderBottom: '1px solid #eee', color: '#2c3e50'}}>Donors</th>
                        <th style={{textAlign: 'left', borderBottom: '1px solid #eee', color: '#2c3e50'}}>Recipients</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.isArray(analytics.matchesByBloodGroup) && analytics.matchesByBloodGroup.length > 0 ? (
                        analytics.matchesByBloodGroup.map(bg => (
                          <tr key={bg.bloodGroup}>
                            <td>{bg.bloodGroup}</td>
                            <td>{bg.donors}</td>
                            <td>{bg.recipients}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3}>No analytics data available.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div style={{ marginTop: 24 }}>
                  <h3>Blockchain Organ Match Logs</h3>
                  <button onClick={fetchBlockchainMatchCount} disabled={blockchainLoading}>
                    {blockchainLoading ? 'Loading...' : 'Fetch Organ Match Count from Blockchain'}
                  </button>
                  {blockchainMatchCount !== null && (
                    <div style={{ marginTop: 8, color: blockchainMatchCount.toString().startsWith('Error') ? 'red' : undefined }}>
                      <strong>Organ Matches on Blockchain:</strong> {blockchainMatchCount}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
        {activeTab === 'campaigns' && (
          <div className="overview-section">
            <h3>Campaigns & Events</h3>
            {campaignLoading && <p>Loading campaigns...</p>}
            {campaignError && <p style={{color: 'red'}}>{campaignError}</p>}
            <form onSubmit={handleCampaignSubmit} style={{marginBottom: '2rem'}}>
              <input type="text" placeholder="Title" value={editCampaign ? editCampaign.title : newCampaign.title} onChange={e => handleCampaignChange('title', e.target.value)} required style={{marginRight: '1rem'}} />
              <input type="text" placeholder="Description" value={editCampaign ? editCampaign.description : newCampaign.description} onChange={e => handleCampaignChange('description', e.target.value)} required style={{marginRight: '1rem'}} />
              <input type="date" value={editCampaign ? editCampaign.date : newCampaign.date} onChange={e => handleCampaignChange('date', e.target.value)} style={{marginRight: '1rem'}} />
              <button type="submit">{editCampaign ? 'Update' : 'Create'}</button>
              {editCampaign && <button type="button" onClick={() => setEditCampaign(null)} style={{marginLeft: '1rem'}}>Cancel</button>}
            </form>
            <ul>
              {campaigns.map(c => (
                <li key={c.id} style={{marginBottom: '1rem'}}>
                  <strong>{c.title}</strong> ({c.date ? new Date(c.date).toLocaleDateString() : 'No date'})<br/>
                  {c.description}<br/>
                  <button onClick={() => handleEdit(c)} style={{marginRight: '1rem'}}>Edit</button>
                  <button onClick={() => handleDelete(c.id)}>Delete</button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {activeTab === 'profile' && (
          <div className="profile-section">
            <h3>Admin Profile</h3>
            {success && <div className="success-message">{success}</div>}
            <div className="profile-form">
              <div className="form-group">
                <label>Admin Name</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={e => handleProfileChange('name', e.target.value)}
                  onBlur={handleProfileBlur}
                  disabled={loading}
                />
              </div>
            </div>
          </div>
        )}
        {activeTab === 'doc-moderation' && (
          <div className="profile-section">
            <h3>Document Moderation</h3>
            {docLoading && <p>Loading documents...</p>}
            {docError && <p style={{ color: 'red' }}>{docError}</p>}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>User ID</th>
                  <th>Description</th>
                  <th>Filename</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(documents) && documents.length > 0 ? (
                  documents.map(doc => (
                    <tr key={doc.id}>
                      <td>{doc.id}</td>
                      <td>{doc.userId}</td>
                      <td>{doc.description}</td>
                      <td>{doc.filename}</td>
                      <td>{doc.status}</td>
                      <td>
                        <button onClick={() => handleDocStatus(doc.id, 'approved')} disabled={doc.status === 'approved'} style={{ marginRight: 8 }}>Approve</button>
                        <button onClick={() => handleDocStatus(doc.id, 'rejected')} disabled={doc.status === 'rejected'}>Reject</button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6}>{docLoading ? 'Loading...' : 'No documents to moderate.'}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard; 