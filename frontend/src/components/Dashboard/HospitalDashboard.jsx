import React, { useState } from 'react';
import './Dashboard.css';
import { useEffect } from 'react';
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

const HospitalDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('patients');
  const [profile, setProfile] = useState({
    name: user?.name || '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [description, setDescription] = useState('');
  const [documents, setDocuments] = useState([]);
  const [matches, setMatches] = useState([]);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);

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

  const fetchDocuments = async () => {
    const res = await fetch('http://localhost:3001/api/auth/documents');
    const docs = await res.json();
    setDocuments(docs.filter(doc => doc.userId === String(user.id)));
  };

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;
    setLoading(true);
    setSuccess('');
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('userId', user.id);
    formData.append('description', description);
    try {
      const res = await fetch('http://localhost:3001/api/auth/documents/upload', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        setSuccess('Document uploaded!');
        setSelectedFile(null);
        setDescription('');
        fetchDocuments();
        setTimeout(() => setSuccess(''), 1200);
        // Blockchain logging: log hash of filename + description
        if (window.ethereum) {
          await ensureSepoliaNetwork();
          const provider = new ethers.BrowserProvider(window.ethereum);
          const signer = await provider.getSigner();
          const contract = getLifeLinkRegistryContract(signer);
          // Use ethers.utils.keccak256 to hash the filename + description
          const hashInput = selectedFile.name + ':' + description;
          const hash = ethers.keccak256(ethers.toUtf8Bytes(hashInput));
          await contract.updateConsent(hash);
        }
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

  useEffect(() => {
    if (activeTab === 'documents') fetchDocuments();
    // eslint-disable-next-line
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'matches') {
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

  useEffect(() => { fetchNotifications(); }, []);

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>🏥 Hospital Dashboard</h1>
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
        <p>Welcome, {profile.name || 'Hospital Staff'}!</p>
      </div>
      <div className="dashboard-tabs">
        <button className={`tab ${activeTab === 'patients' ? 'active' : ''}`} onClick={() => setActiveTab('patients')}>Patients</button>
        <button className={`tab ${activeTab === 'documents' ? 'active' : ''}`} onClick={() => setActiveTab('documents')}>Document Verification</button>
        <button className={`tab ${activeTab === 'matches' ? 'active' : ''}`} onClick={() => setActiveTab('matches')}>Matches</button>
        <button className={`tab ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>Profile</button>
      </div>
      <div className="dashboard-content">
        {activeTab === 'patients' && (
          <div className="overview-section">
            <h3>Patient Management</h3>
            <p>View and manage registered patients here. (Feature coming soon)</p>
          </div>
        )}
        {activeTab === 'documents' && (
          <div className="profile-section">
            <h3>Document Verification</h3>
            {success && <div className="success-message">{success}</div>}
            <form onSubmit={handleUpload} className="profile-form" encType="multipart/form-data">
              <div className="form-group">
                <label>Document Description</label>
                <input type="text" value={description} onChange={e => setDescription(e.target.value)} disabled={loading} />
              </div>
              <div className="form-group">
                <label>Choose File</label>
                <input type="file" onChange={handleFileChange} disabled={loading} />
              </div>
              <button className="action-btn primary" type="submit" disabled={loading || !selectedFile}>
                {loading ? 'Uploading...' : 'Upload Document'}
              </button>
            </form>
            <h4 style={{ marginTop: '2rem' }}>Uploaded Documents</h4>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {documents.map(doc => (
                <li key={doc.id} style={{ marginBottom: '1rem', background: '#f8f9fa', borderRadius: 8, padding: '1rem' }}>
                  <strong>{doc.filename}</strong> ({doc.mimetype}, {Math.round(doc.size / 1024)} KB)<br />
                  <span style={{ color: '#7f8c8d' }}>{doc.description}</span><br />
                  <span style={{ fontSize: '0.85rem', color: '#95a5a6' }}>Uploaded: {new Date(doc.uploadedAt).toLocaleString()}</span>
                </li>
              ))}
              {documents.length === 0 && <li>No documents uploaded yet.</li>}
            </ul>
          </div>
        )}
        {activeTab === 'matches' && (
          <div className="profile-section">
            <h3>Recipient-Donor Matches</h3>
            {matchLoading && <p>Loading matches...</p>}
            {matchError && <p style={{color: 'red'}}>{matchError}</p>}
            {(!matchLoading && matches.length === 0) && <p>No matches found.</p>}
            <ul>
              {matches.map((match, idx) => (
                <li key={idx} style={{marginBottom: '1rem'}}>
                  <strong>Recipient:</strong> {match.recipient.name} (Blood Group: {match.recipient.bloodGroup})<br/>
                  <strong>Matching Donors:</strong>
                  <ul>
                    {match.donors.length === 0 && <li>No donors found</li>}
                    {match.donors.map(donor => (
                      <li key={donor.id}>{donor.name} (Blood Group: {donor.bloodGroup})</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )}
        {activeTab === 'profile' && (
          <div className="profile-section">
            <h3>Hospital Profile</h3>
            {success && <div className="success-message">{success}</div>}
            <div className="profile-form">
              <div className="form-group">
                <label>Hospital Name</label>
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
      </div>
    </div>
  );
};

export default HospitalDashboard; 