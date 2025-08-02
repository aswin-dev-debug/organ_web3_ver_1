import { useState, useEffect } from 'react'
import './App.css'
import Login from './components/Auth/Login'
import Register from './components/Auth/Register'
import DonorDashboard from './components/Dashboard/DonorDashboard'
import RecipientDashboard from './components/Dashboard/RecipientDashboard'
import HospitalDashboard from './components/Dashboard/HospitalDashboard'
import AdminDashboard from './components/Dashboard/AdminDashboard'

function App() {
  const [currentView, setCurrentView] = useState('welcome'); // welcome, login, register, dashboard
  const [user, setUser] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [campaignsError, setCampaignsError] = useState('');

  useEffect(() => {
    // Only fetch campaigns if not logged in
    if (!user) {
      setCampaignsLoading(true);
      fetch('http://localhost:3001/api/auth/campaigns')
        .then(res => res.json())
        .then(data => {
          setCampaigns(data.campaigns || []);
          setCampaignsLoading(false);
        })
        .catch(() => {
          setCampaignsError('Failed to load campaigns');
          setCampaignsLoading(false);
        });
    }
  }, [user]);

  const handleLogin = (userData) => {
    setUser({ ...userData.user, token: userData.token });
    setCurrentView('dashboard');
  };

  const handleSwitchToLogin = () => {
    setCurrentView('login');
  };

  const handleSwitchToRegister = () => {
    setCurrentView('register');
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentView('welcome');
  };

  const handleRegisterClick = (role) => {
    setCurrentView('register');
  };

  // Show Register component
  if (currentView === 'register') {
    return (
      <Register
        onRegister={handleSwitchToLogin}
        onSwitchToLogin={handleSwitchToLogin}
      />
    );
  }

  // Show Login component
  if (currentView === 'login') {
    return (
      <Login 
        onLogin={handleLogin}
        onSwitchToRegister={handleSwitchToRegister}
      />
    );
  }

  // Show Dashboard if user is logged in
  if (currentView === 'dashboard' && user) {
    let DashboardComponent = null;
    if (user.role === 'donor') DashboardComponent = DonorDashboard;
    else if (user.role === 'recipient') DashboardComponent = RecipientDashboard;
    else if (user.role === 'hospital') DashboardComponent = HospitalDashboard;
    else if (user.role === 'admin') DashboardComponent = AdminDashboard;
  return (
      <div className="App">
        <header className="App-header">
          <h1>🫀 LifeLink</h1>
          <div className="user-info">
            <span>Welcome, {user.name}</span>
            <button onClick={handleLogout} className="logout-btn">Logout</button>
          </div>
        </header>
        <DashboardComponent user={user} />
      </div>
    );
  }

  // Show Welcome page (default)
  return (
    <div className="App">
      <header className="App-header">
        <h1>🫀 LifeLink</h1>
        <p>Organ Donation & Registry System</p>
        <p className="subtitle">Connecting Lives Through Digital Trust</p>
      </header>
      
      <main className="App-main">
        <div className="welcome-section">
          <h2>Welcome to LifeLink</h2>
          <p>Your secure platform for organ donation registration and recipient matching.</p>
          
          <div className="feature-grid">
            <div className="feature-card">
              <h3>🔐 Secure Registration</h3>
              <p>Register as a donor or recipient with blockchain-verified identity</p>
            </div>
            <div className="feature-card">
              <h3>🏥 Hospital Dashboard</h3>
              <p>Manage patients and view real-time organ matches</p>
            </div>
            <div className="feature-card">
              <h3>📊 Analytics</h3>
              <p>Track donation trends and campaign effectiveness</p>
            </div>
            <div className="feature-card">
              <h3>🔔 Notifications</h3>
              <p>Get alerts for matches and important updates</p>
            </div>
          </div>
        </div>
        
        {/* Public Campaigns/Events Section */}
        <div className="campaigns-section" style={{ marginTop: '2rem' }}>
          <h2>Upcoming Campaigns & Events</h2>
          {campaignsLoading && <p>Loading campaigns...</p>}
          {campaignsError && <p style={{ color: 'red' }}>{campaignsError}</p>}
          <div className="campaigns-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {campaigns.map(c => (
              <div key={c.id} className="campaign-card" style={{ background: 'white', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.07)', padding: '1.5rem' }}>
                <h3 style={{ color: '#667eea', marginBottom: '0.5rem' }}>{c.title}</h3>
                <p style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>{c.description}</p>
                <p style={{ color: '#7f8c8d', fontSize: '0.95rem' }}>Date: {c.date ? new Date(c.date).toLocaleDateString() : 'TBA'}</p>
              </div>
            ))}
            {(!campaignsLoading && campaigns.length === 0) && <p>No upcoming campaigns or events.</p>}
          </div>
        </div>
        
        <div className="cta-section">
          <button 
            className="cta-button primary"
            onClick={() => handleRegisterClick('donor')}
          >
            Register as Donor
          </button>
          <button 
            className="cta-button secondary"
            onClick={() => handleRegisterClick('recipient')}
          >
            Register as Recipient
          </button>
          <button 
            className="cta-button tertiary"
            onClick={handleSwitchToLogin}
          >
            Login
        </button>
        </div>
      </main>
      
      <footer className="App-footer">
        <p>&copy; 2024 LifeLink. Connecting lives through digital trust.</p>
      </footer>
      </div>
  )
}

export default App
