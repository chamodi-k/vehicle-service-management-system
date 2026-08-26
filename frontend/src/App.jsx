import React, { useState, useEffect } from 'react';
import { 
  Wrench, User, LogOut, Car, Calendar, FileText, CheckCircle, 
  Clock, ShieldAlert, Plus, DollarSign, Users, Package, AlertCircle 
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Authentication Fields
  const [authRole, setAuthRole] = useState('customer'); // customer, admin, mechanic
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);

  // App State Data
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [history, setHistory] = useState([]);
  const [adminBookings, setAdminBookings] = useState([]);
  const [mechanics, setMechanics] = useState([]);
  const [parts, setParts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [mechanicJobs, setMechanicJobs] = useState([]);

  // Modals & Active Selections
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showPartModal, setShowPartModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showPartUsageModal, setShowPartUsageModal] = useState(false);

  // Selection references for modals
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [invoiceParts, setInvoiceParts] = useState([]);

  // Form Fields
  const [vehNum, setVehNum] = useState('');
  const [vehBrand, setVehBrand] = useState('');
  const [vehModel, setVehModel] = useState('');
  const [vehYear, setVehYear] = useState('');
  const [vehMileage, setVehMileage] = useState('');

  const [bookVehId, setBookVehId] = useState('');
  const [bookType, setBookType] = useState('Oil Change');
  const [bookDate, setBookDate] = useState('');
  const [bookTime, setBookTime] = useState('09:00 AM');

  const [assignMechId, setAssignMechId] = useState('');
  const [assignCharge, setAssignCharge] = useState('3500');

  const [partsUsage, setPartsUsage] = useState([]);
  const [usagePartId, setUsagePartId] = useState('');
  const [usageQty, setUsageQty] = useState(1);
  const [completeNotes, setCompleteNotes] = useState('');

  const [payMethod, setPayMethod] = useState('Card');
  const [payAmount, setPayAmount] = useState('');

  const [editPartId, setEditPartId] = useState('');
  const [partName, setPartName] = useState('');
  const [partQty, setPartQty] = useState('');
  const [partCost, setPartCost] = useState('');
  const [partSelling, setPartSelling] = useState('');

  // Clear notifications
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError('');
        setSuccess('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, success]);

  // Load Dashboard Data based on role
  useEffect(() => {
    if (!token) return;
    if (user?.role === 'customer') {
      fetchCustomerData();
    } else if (user?.role === 'admin') {
      fetchAdminData();
    } else if (user?.role === 'mechanic') {
      fetchMechanicData();
    }
  }, [token, user]);

  const fetchCustomerData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const vehRes = await fetch(`${API_URL}/customer/vehicles`, { headers });
      const bookRes = await fetch(`${API_URL}/customer/bookings`, { headers });
      const histRes = await fetch(`${API_URL}/customer/history`, { headers });

      if (vehRes.ok) setVehicles(await vehRes.json());
      if (bookRes.ok) setBookings(await bookRes.json());
      if (histRes.ok) setHistory(await histRes.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAdminData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const bookRes = await fetch(`${API_URL}/admin/bookings`, { headers });
      const mechRes = await fetch(`${API_URL}/admin/mechanics`, { headers });
      const partRes = await fetch(`${API_URL}/admin/parts`, { headers });
      const invRes = await fetch(`${API_URL}/admin/invoices`, { headers });

      if (bookRes.ok) setAdminBookings(await bookRes.json());
      if (mechRes.ok) setMechanics(await mechRes.json());
      if (partRes.ok) setParts(await partRes.json());
      if (invRes.ok) setInvoices(await invRes.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMechanicData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const jobRes = await fetch(`${API_URL}/mechanic/services`, { headers });
      const partRes = await fetch(`${API_URL}/admin/parts`, { headers }); // Mechanics can view parts database

      if (jobRes.ok) setMechanicJobs(await jobRes.json());
      if (partRes.ok) setParts(await partRes.json());
    } catch (err) {
      console.error(err);
    }
  };

  // Auth Operations
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const body = authRole === 'admin' 
      ? { email: loginEmail, password: loginPassword, role: authRole }
      : authRole === 'mechanic'
      ? { phone: loginPhone, role: authRole }
      : { email: loginEmail, password: loginPassword, role: authRole };

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setActiveTab('dashboard');
      setSuccess('Logged in successfully');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: regName, email: regEmail, phone: regPhone, password: regPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setActiveTab('dashboard');
      setSuccess('Registration successful');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setVehicles([]);
    setBookings([]);
    setHistory([]);
    setAdminBookings([]);
    setMechanics([]);
    setParts([]);
    setInvoices([]);
    setMechanicJobs([]);
  };

  // Customer Operations
  const handleAddVehicle = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/customer/vehicles`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          vehicle_number: vehNum, brand: vehBrand, model: vehModel, 
          year: vehYear, mileage: vehMileage 
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add vehicle');
      
      setSuccess(data.message);
      setShowVehicleModal(false);
      fetchCustomerData();
      // Reset fields
      setVehNum(''); setVehBrand(''); setVehModel(''); setVehYear(''); setVehMileage('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBookService = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/customer/bookings`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          vehicle_id: bookVehId, service_type: bookType, 
          booking_date: bookDate, booking_time: bookTime 
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to submit booking');

      setSuccess(data.message);
      setShowBookingModal(false);
      fetchCustomerData();
    } catch (err) {
      setError(err.message);
    }
  };

  const openPaymentModal = (invoice) => {
    setSelectedInvoice(invoice);
    setPayAmount(invoice.TOTAL_AMOUNT);
    setShowPayModal(true);
  };

  const handlePayInvoice = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/customer/pay`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          invoice_id: selectedInvoice.INVOICE_ID, 
          payment_method: payMethod, 
          amount: payAmount 
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Payment processing failed');

      setSuccess(data.message);
      setShowPayModal(false);
      fetchCustomerData();
    } catch (err) {
      setError(err.message);
    }
  };

  const viewInvoiceDetails = async (record) => {
    setSelectedRecord(record);
    try {
      const res = await fetch(`${API_URL}/customer/history/${record.RECORD_ID}/parts`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const partsUsed = await res.json();
        setInvoiceParts(partsUsed);
      }
      setShowPartUsageModal(true);
    } catch (err) {
      console.error(err);
    }
  };

  // Admin Operations
  const openAssignModal = (booking) => {
    setSelectedBooking(booking);
    // Select first available mechanic as default
    const availableMech = mechanics.find(m => m.STATUS === 'Available');
    setAssignMechId(availableMech ? availableMech.MECHANIC_ID : '');
    setShowAssignModal(true);
  };

  const handleAssignMechanic = async (e) => {
    e.preventDefault();
    if (!assignMechId) {
      setError('Please select an available mechanic');
      return;
    }
    try {
      const res = await fetch(`${API_URL}/admin/assign`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          booking_id: selectedBooking.BOOKING_ID, 
          mechanic_id: assignMechId, 
          service_charge: assignCharge 
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Assignment failed');

      setSuccess(data.message);
      setShowAssignModal(false);
      fetchAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePartInventorySubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/admin/parts`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          part_id: editPartId || undefined,
          name: partName,
          stock_quantity: partQty,
          cost_price: partCost,
          selling_price: partSelling
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Inventory update failed');

      setSuccess(data.message);
      setShowPartModal(false);
      fetchAdminData();
      // Reset
      setEditPartId(''); setPartName(''); setPartQty(''); setPartCost(''); setPartSelling('');
    } catch (err) {
      setError(err.message);
    }
  };

  const openEditPartModal = (part) => {
    setEditPartId(part.PART_ID);
    setPartName(part.NAME);
    setPartQty(part.STOCK_QUANTITY);
    setPartCost(part.COST_PRICE);
    setPartSelling(part.SELLING_PRICE);
    setShowPartModal(true);
  };

  // Mechanic Operations
  const fetchActiveJobParts = async (recordId) => {
    try {
      const res = await fetch(`${API_URL}/mechanic/services/${recordId}/parts`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setPartsUsage(await res.json());
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRecordPartUsage = async (recordId) => {
    if (!usagePartId) {
      setError('Please select a spare part');
      return;
    }
    try {
      const res = await fetch(`${API_URL}/mechanic/add-part`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          record_id: recordId, 
          part_id: usagePartId, 
          quantity: usageQty 
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add part');

      setSuccess(data.message);
      fetchActiveJobParts(recordId);
      // Refresh parts list to update remaining quantities visually
      fetchMechanicData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCompleteService = async (recordId) => {
    if (!completeNotes) {
      setError('Please provide service completion notes');
      return;
    }
    try {
      const res = await fetch(`${API_URL}/mechanic/complete`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          record_id: recordId, 
          notes: completeNotes 
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Completion transaction failed');

      setSuccess(data.message);
      setCompleteNotes('');
      setSelectedRecord(null);
      setPartsUsage([]);
      fetchMechanicData();
    } catch (err) {
      setError(err.message);
    }
  };

  // RENDER AUTHENTICATION
  if (!token) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">
              <Wrench size={32} />
            </div>
            <h1>GearShift</h1>
            <p>Vehicle Service Management System</p>
          </div>

          <div className="auth-tabs">
            <button className={`auth-tab ${authRole === 'customer' && !isRegister ? 'active' : ''}`} onClick={() => { setAuthRole('customer'); setIsRegister(false); }}>Customer</button>
            <button className={`auth-tab ${authRole === 'mechanic' && !isRegister ? 'active' : ''}`} onClick={() => { setAuthRole('mechanic'); setIsRegister(false); }}>Mechanic</button>
            <button className={`auth-tab ${authRole === 'admin' && !isRegister ? 'active' : ''}`} onClick={() => { setAuthRole('admin'); setIsRegister(false); }}>Admin</button>
            <button className={`auth-tab ${isRegister ? 'active' : ''}`} onClick={() => setIsRegister(true)}>Register</button>
          </div>

          {error && <div className="alert-error">{error}</div>}
          {success && <div className="alert-success">{success}</div>}

          {isRegister ? (
            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" type="text" value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="e.g. John Doe" required />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-input" type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="e.g. john@example.com" required />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" type="tel" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} placeholder="e.g. 0777123456" required />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-input" type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="••••••••" required />
              </div>
              <button className="btn" type="submit">Create Account</button>
            </form>
          ) : (
            <form onSubmit={handleLogin}>
              {authRole === 'mechanic' ? (
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input className="form-input" type="text" value={loginPhone} onChange={(e) => setLoginPhone(e.target.value)} placeholder="e.g. 0771234567" required />
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Log in using your registered phone number</p>
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input className="form-input" type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder={authRole === 'admin' ? 'admin@system.com' : 'john@example.com'} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input className="form-input" type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="••••••••" required />
                  </div>
                </>
              )}
              <button className="btn" type="submit">Sign In</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* SIDEBAR NAVIGATION */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <Wrench className="sidebar-logo-text" size={24} style={{ color: 'var(--primary)' }} />
          <span className="sidebar-logo-text">GearShift</span>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">
            {user?.name ? user.name.charAt(0) : 'U'}
          </div>
          <div className="user-info">
            <h4>{user?.name || 'User'}</h4>
            <span>{user?.role}</span>
          </div>
        </div>

        <nav className="sidebar-menu">
          <li className={`menu-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
            <Users size={18} /> Dashboard
          </li>

          {user?.role === 'customer' && (
            <>
              <li className={`menu-item ${activeTab === 'vehicles' ? 'active' : ''}`} onClick={() => setActiveTab('vehicles')}>
                <Car size={18} /> My Vehicles
              </li>
              <li className={`menu-item ${activeTab === 'bookings' ? 'active' : ''}`} onClick={() => setActiveTab('bookings')}>
                <Calendar size={18} /> Book Service
              </li>
              <li className={`menu-item ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
                <FileText size={18} /> Service History
              </li>
            </>
          )}

          {user?.role === 'admin' && (
            <>
              <li className={`menu-item ${activeTab === 'bookings' ? 'active' : ''}`} onClick={() => setActiveTab('bookings')}>
                <Calendar size={18} /> Manage Bookings
              </li>
              <li className={`menu-item ${activeTab === 'mechanics' ? 'active' : ''}`} onClick={() => setActiveTab('mechanics')}>
                <Wrench size={18} /> Mechanics List
              </li>
              <li className={`menu-item ${activeTab === 'inventory' ? 'active' : ''}`} onClick={() => setActiveTab('inventory')}>
                <Package size={18} /> Parts Inventory
              </li>
              <li className={`menu-item ${activeTab === 'invoices' ? 'active' : ''}`} onClick={() => setActiveTab('invoices')}>
                <DollarSign size={18} /> Invoices & Bills
              </li>
            </>
          )}

          {user?.role === 'mechanic' && (
            <>
              <li className={`menu-item ${activeTab === 'jobs' ? 'active' : ''}`} onClick={() => setActiveTab('jobs')}>
                <Wrench size={18} /> Assigned Jobs
              </li>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <li className="menu-item" onClick={handleLogout} style={{ color: 'var(--danger)', borderLeft: 'none' }}>
            <LogOut size={18} /> Sign Out
          </li>
        </div>
      </aside>

      {/* MAIN VIEW AREA */}
      <main className="main-content">
        {error && <div className="alert-error" style={{ marginBottom: '1.5rem' }}>{error}</div>}
        {success && <div className="alert-success" style={{ marginBottom: '1.5rem' }}>{success}</div>}

        {/* -------------------- CUSTOMER PORTALS -------------------- */}
        {user?.role === 'customer' && (
          <>
            {activeTab === 'dashboard' && (
              <div>
                <div className="page-header">
                  <div className="page-title">
                    <h2>Welcome back, {user.name}!</h2>
                    <p>Track your vehicle service statuses and history.</p>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-icon"><Car /></div>
                    <div className="stat-info">
                      <span>Registered Vehicles</span>
                      <h3>{vehicles.length}</h3>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon"><Clock /></div>
                    <div className="stat-info">
                      <span>Pending Bookings</span>
                      <h3>{bookings.filter(b => b.STATUS === 'Pending').length}</h3>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon"><CheckCircle /></div>
                    <div className="stat-info">
                      <span>Completed Services</span>
                      <h3>{history.length}</h3>
                    </div>
                  </div>
                </div>

                <div className="content-grid">
                  <div className="card">
                    <div className="card-title"><Calendar size={20} /> Active Service Bookings</div>
                    {bookings.length === 0 ? (
                      <div className="empty-state">
                        <Clock className="empty-state-icon" size={48} />
                        <p>No service bookings found. Schedule one today!</p>
                      </div>
                    ) : (
                      <div className="table-container">
                        <table className="custom-table">
                          <thead>
                            <tr>
                              <th>Vehicle</th>
                              <th>Service Type</th>
                              <th>Date</th>
                              <th>Time</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bookings.map(b => (
                              <tr key={b.BOOKING_ID}>
                                <td>{b.BRAND} {b.MODEL} ({b.VEHICLE_NUMBER})</td>
                                <td>{b.SERVICE_TYPE}</td>
                                <td>{b.BOOKING_DATE}</td>
                                <td>{b.BOOKING_TIME}</td>
                                <td>
                                  <span className={`badge badge-${b.STATUS.toLowerCase()}`}>
                                    {b.STATUS}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="card">
                    <div className="card-title"><Car size={20} /> My Vehicles</div>
                    {vehicles.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No vehicles registered yet.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {vehicles.slice(0, 3).map(v => (
                          <div key={v.VEHICLE_ID} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '0.5rem', padding: '0.75rem 1rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                              <span>{v.BRAND} {v.MODEL}</span>
                              <span style={{ color: 'var(--primary)' }}>{v.VEHICLE_NUMBER}</span>
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                              Year: {v.YEAR} | Mileage: {v.MILEAGE.toLocaleString()} km
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <button className="btn" style={{ marginTop: '1.5rem' }} onClick={() => setShowVehicleModal(true)}>
                      <Plus size={16} /> Add Vehicle
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'vehicles' && (
              <div>
                <div className="page-header">
                  <div className="page-title">
                    <h2>My Fleet</h2>
                    <p>Manage your registered vehicles.</p>
                  </div>
                  <button className="btn" style={{ width: 'auto' }} onClick={() => setShowVehicleModal(true)}>
                    <Plus size={16} /> Add New Vehicle
                  </button>
                </div>

                {vehicles.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <Car size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
                    <h3>No vehicles registered</h3>
                    <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Register your vehicle to book a service.</p>
                  </div>
                ) : (
                  <div className="vehicles-grid">
                    {vehicles.map(v => (
                      <div className="vehicle-card" key={v.VEHICLE_ID}>
                        <span className="vehicle-number-badge">{v.VEHICLE_NUMBER}</span>
                        <h3>{v.BRAND}</h3>
                        <p>{v.MODEL}</p>
                        <div className="vehicle-meta">
                          <div>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>YEAR</span>
                            <strong>{v.YEAR}</strong>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>MILEAGE</span>
                            <strong>{v.MILEAGE.toLocaleString()} km</strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'bookings' && (
              <div>
                <div className="page-header">
                  <div className="page-title">
                    <h2>Book Service Appointment</h2>
                    <p>Schedule your vehicle check-ups, oil changes, or repairs.</p>
                  </div>
                </div>

                <div className="content-grid" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
                  <div className="card">
                    <div className="card-title">Schedule New Appointment</div>
                    {vehicles.length === 0 ? (
                      <div className="empty-state">
                        <AlertCircle className="empty-state-icon" size={48} />
                        <p style={{ marginBottom: '1.5rem' }}>You need to add a vehicle before booking a service.</p>
                        <button className="btn" style={{ width: 'auto' }} onClick={() => { setShowVehicleModal(true) }}><Plus size={16} /> Add Vehicle</button>
                      </div>
                    ) : (
                      <form onSubmit={handleBookService}>
                        <div className="form-group">
                          <label className="form-label">Select Vehicle</label>
                          <select className="form-select" value={bookVehId} onChange={(e) => setBookVehId(e.target.value)} required>
                            <option value="">-- Select Registered Vehicle --</option>
                            {vehicles.map(v => (
                              <option key={v.VEHICLE_ID} value={v.VEHICLE_ID}>{v.BRAND} {v.MODEL} - {v.VEHICLE_NUMBER}</option>
                            ))}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Service Required</label>
                          <select className="form-select" value={bookType} onChange={(e) => setBookType(e.target.value)}>
                            <option value="Oil Change">Oil Change</option>
                            <option value="Full Service">Full Service</option>
                            <option value="Brake Repair">Brake Repair</option>
                            <option value="Engine Repair">Engine Repair</option>
                            <option value="General Diagnosis">General Diagnosis</option>
                          </select>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                          <div className="form-group">
                            <label className="form-label">Date</label>
                            <input className="form-input" type="date" value={bookDate} onChange={(e) => setBookDate(e.target.value)} required />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Preferred Time Slot</label>
                            <select className="form-select" value={bookTime} onChange={(e) => setBookTime(e.target.value)}>
                              <option value="09:00 AM">09:00 AM - 11:00 AM</option>
                              <option value="11:00 AM">11:00 AM - 01:00 PM</option>
                              <option value="02:00 PM">02:00 PM - 04:00 PM</option>
                              <option value="04:00 PM">04:00 PM - 06:00 PM</option>
                            </select>
                          </div>
                        </div>
                        <button className="btn" type="submit" style={{ marginTop: '1rem' }}><Calendar size={18} /> Confirm Appointment Booking</button>
                      </form>
                    )}
                  </div>

                  <div className="card">
                    <div className="card-title">Booking Rules</div>
                    <ul style={{ color: 'var(--text-muted)', fontSize: '0.9rem', paddingLeft: '1.25rem', lineHeight: 1.8 }}>
                      <li>Please ensure your vehicle is registered prior to bookings.</li>
                      <li>Bookings can be rescheduled or cancelled before mechanic assignment.</li>
                      <li>Once assigned, spare parts usage can be logged by the mechanic.</li>
                      <li>Invoice will be automatically generated upon service completion.</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <div>
                <div className="page-header">
                  <div className="page-title">
                    <h2>Service History & Invoices</h2>
                    <p>Track past repairs, spare parts cost, and complete payments.</p>
                  </div>
                </div>

                <div className="card">
                  {history.length === 0 ? (
                    <div className="empty-state">
                      <FileText className="empty-state-icon" size={48} />
                      <p>No completed service records found.</p>
                    </div>
                  ) : (
                    <div className="table-container">
                      <table className="custom-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Vehicle</th>
                            <th>Service</th>
                            <th>Mechanic</th>
                            <th>Notes</th>
                            <th>Total Bill</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {history.map(h => (
                            <tr key={h.RECORD_ID}>
                              <td>{h.SERVICE_DATE}</td>
                              <td>{h.BRAND} {h.MODEL} ({h.VEHICLE_NUMBER})</td>
                              <td>{h.SERVICE_TYPE}</td>
                              <td>{h.MECHANIC_NAME}</td>
                              <td>{h.NOTES}</td>
                              <td>Rs. {h.TOTAL_AMOUNT?.toLocaleString() || h.SERVICE_CHARGE?.toLocaleString()}</td>
                              <td>
                                <span className={`badge badge-${h.PAYMENT_STATUS?.toLowerCase() || 'pending'}`}>
                                  {h.PAYMENT_STATUS || 'Pending'}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                  <button className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', width: 'auto' }} onClick={() => viewInvoiceDetails(h)}>
                                    Details
                                  </button>
                                  {h.PAYMENT_STATUS === 'Pending' && (
                                    <button className="btn" style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', width: 'auto' }} onClick={() => openPaymentModal(h)}>
                                      Pay
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* -------------------- ADMIN PORTALS -------------------- */}
        {user?.role === 'admin' && (
          <>
            {activeTab === 'dashboard' && (
              <div>
                <div className="page-header">
                  <div className="page-title">
                    <h2>Admin Operations Dashboard</h2>
                    <p>Overview of system bookings, mechanics, and billing status.</p>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-icon"><Calendar /></div>
                    <div className="stat-info">
                      <span>Total Bookings</span>
                      <h3>{adminBookings.length}</h3>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon"><Users /></div>
                    <div className="stat-info">
                      <span>Mechanics</span>
                      <h3>{mechanics.length}</h3>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon"><Package /></div>
                    <div className="stat-info">
                      <span>Spare Parts In Stock</span>
                      <h3>{parts.filter(p => p.STOCK_QUANTITY > 0).length}</h3>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon"><DollarSign /></div>
                    <div className="stat-info">
                      <span>Paid Invoices</span>
                      <h3>{invoices.filter(i => i.PAYMENT_STATUS === 'Paid').length}</h3>
                    </div>
                  </div>
                </div>

                <div className="full-grid">
                  <div className="card">
                    <div className="card-title">Pending Assignments</div>
                    {adminBookings.filter(b => b.STATUS === 'Pending').length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No pending bookings to assign.</p>
                    ) : (
                      <div className="table-container">
                        <table className="custom-table">
                          <thead>
                            <tr>
                              <th>Customer</th>
                              <th>Phone</th>
                              <th>Vehicle</th>
                              <th>Service</th>
                              <th>Date/Time</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {adminBookings.filter(b => b.STATUS === 'Pending').map(b => (
                              <tr key={b.BOOKING_ID}>
                                <td>{b.CUSTOMER_NAME}</td>
                                <td>{b.CUSTOMER_PHONE}</td>
                                <td>{b.BRAND} {b.MODEL} ({b.VEHICLE_NUMBER})</td>
                                <td>{b.SERVICE_TYPE}</td>
                                <td>{b.BOOKING_DATE} | {b.BOOKING_TIME}</td>
                                <td>
                                  <button className="btn" style={{ width: 'auto', padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => openAssignModal(b)}>
                                    Assign Mechanic
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'bookings' && (
              <div>
                <div className="page-header">
                  <div className="page-title">
                    <h2>Manage Bookings</h2>
                    <p>Confirm, schedule, and assign mechanics to service requests.</p>
                  </div>
                </div>

                <div className="card">
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Customer</th>
                          <th>Vehicle</th>
                          <th>Service Type</th>
                          <th>Date</th>
                          <th>Time</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminBookings.map(b => (
                          <tr key={b.BOOKING_ID}>
                            <td>{b.BOOKING_ID}</td>
                            <td>{b.CUSTOMER_NAME} <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.CUSTOMER_PHONE}</span></td>
                            <td>{b.BRAND} {b.MODEL} <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.VEHICLE_NUMBER}</span></td>
                            <td>{b.SERVICE_TYPE}</td>
                            <td>{b.BOOKING_DATE}</td>
                            <td>{b.BOOKING_TIME}</td>
                            <td>
                              <span className={`badge badge-${b.STATUS.toLowerCase()}`}>{b.STATUS}</span>
                            </td>
                            <td>
                              {b.STATUS === 'Pending' ? (
                                <button className="btn" style={{ width: 'auto', padding: '0.4rem 0.75rem', fontSize: '0.8rem' }} onClick={() => openAssignModal(b)}>
                                  Assign
                                </button>
                              ) : (
                                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Confirmed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'mechanics' && (
              <div>
                <div className="page-header">
                  <div className="page-title">
                    <h2>Mechanic Workforce</h2>
                    <p>View specialty, workload capacity, and current availability status.</p>
                  </div>
                </div>

                <div className="card">
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Name</th>
                          <th>Phone</th>
                          <th>Specialty</th>
                          <th>Availability Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mechanics.map(m => (
                          <tr key={m.MECHANIC_ID}>
                            <td>{m.MECHANIC_ID}</td>
                            <td><strong>{m.NAME}</strong></td>
                            <td>{m.PHONE}</td>
                            <td>{m.SPECIALTY}</td>
                            <td>
                              <span className={`badge badge-${m.STATUS === 'Available' ? 'completed' : 'pending'}`}>
                                {m.STATUS}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'inventory' && (
              <div>
                <div className="page-header">
                  <div className="page-title">
                    <h2>Spare Parts Inventory</h2>
                    <p>Track part quantities, cost details, and edit billing prices.</p>
                  </div>
                  <button className="btn" style={{ width: 'auto' }} onClick={() => {
                    setEditPartId(''); setPartName(''); setPartQty(''); setPartCost(''); setPartSelling('');
                    setShowPartModal(true);
                  }}>
                    <Plus size={16} /> Add New Part
                  </button>
                </div>

                <div className="card">
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Part ID</th>
                          <th>Part Name</th>
                          <th>Stock Count</th>
                          <th>Cost Price</th>
                          <th>Selling Price</th>
                          <th>Profit Margin</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parts.map(p => (
                          <tr key={p.PART_ID}>
                            <td>{p.PART_ID}</td>
                            <td><strong>{p.NAME}</strong></td>
                            <td>
                              <span style={{ color: p.STOCK_QUANTITY < 10 ? 'var(--danger)' : 'inherit', fontWeight: p.STOCK_QUANTITY < 10 ? 700 : 'normal' }}>
                                {p.STOCK_QUANTITY} {p.STOCK_QUANTITY < 10 && ' (Low Stock!)'}
                              </span>
                            </td>
                            <td>Rs. {p.COST_PRICE.toLocaleString()}</td>
                            <td>Rs. {p.SELLING_PRICE.toLocaleString()}</td>
                            <td style={{ color: 'var(--secondary)' }}>
                              Rs. {(p.SELLING_PRICE - p.COST_PRICE).toLocaleString()}
                            </td>
                            <td>
                              <button className="btn btn-secondary" style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.8rem' }} onClick={() => openEditPartModal(p)}>
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'invoices' && (
              <div>
                <div className="page-header">
                  <div className="page-title">
                    <h2>Invoices & Bills</h2>
                    <p>Overview of system auto-generated invoice sheets and payments.</p>
                  </div>
                </div>

                <div className="card">
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Invoice ID</th>
                          <th>Customer</th>
                          <th>Vehicle No.</th>
                          <th>Service Type</th>
                          <th>Flat Charge</th>
                          <th>Parts Charge</th>
                          <th>Total Bill</th>
                          <th>Payment Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoices.map(i => (
                          <tr key={i.INVOICE_ID}>
                            <td>#{i.INVOICE_ID}</td>
                            <td>{i.CUSTOMER_NAME}</td>
                            <td>{i.VEHICLE_NUMBER}</td>
                            <td>{i.SERVICE_TYPE}</td>
                            <td>Rs. {i.SERVICE_CHARGE.toLocaleString()}</td>
                            <td>Rs. {i.PARTS_CHARGE.toLocaleString()}</td>
                            <td><strong>Rs. {i.TOTAL_AMOUNT.toLocaleString()}</strong></td>
                            <td>
                              <span className={`badge badge-${i.PAYMENT_STATUS.toLowerCase()}`}>{i.PAYMENT_STATUS}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* -------------------- MECHANIC PORTALS -------------------- */}
        {user?.role === 'mechanic' && (
          <>
            {activeTab === 'dashboard' || activeTab === 'jobs' ? (
              <div>
                <div className="page-header">
                  <div className="page-title">
                    <h2>Mechanic Workspace</h2>
                    <p>Manage assigned services, log used spare parts, and complete jobs.</p>
                  </div>
                </div>

                <div className="content-grid">
                  <div className="card">
                    <div className="card-title">Assigned Active Tasks</div>
                    {mechanicJobs.length === 0 ? (
                      <div className="empty-state">
                        <CheckCircle className="empty-state-icon" size={48} style={{ color: 'var(--secondary)' }} />
                        <p>No active services in progress! You are currently free.</p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {mechanicJobs.map(job => (
                          <div key={job.RECORD_ID} style={{ border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.01)', padding: '1.5rem', borderRadius: '0.75rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                              <div>
                                <span style={{ color: 'var(--primary)', fontSize: '0.85rem', fontWeight: 600 }}>RECORD #{job.RECORD_ID}</span>
                                <h3 style={{ marginTop: '0.25rem' }}>{job.SERVICE_TYPE}</h3>
                              </div>
                              <span className="badge badge-progress">IN PROGRESS</span>
                            </div>
                            
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                              <div>
                                <strong>Vehicle:</strong> {job.BRAND} {job.MODEL} ({job.VEHICLE_NUMBER})
                              </div>
                              <div>
                                <strong>Customer:</strong> {job.CUSTOMER_NAME} ({job.CUSTOMER_PHONE})
                              </div>
                              <div>
                                <strong>Date Assigned:</strong> {job.SERVICE_DATE}
                              </div>
                              <div>
                                <strong>Flat Service Fee:</strong> Rs. {job.SERVICE_CHARGE}
                              </div>
                            </div>

                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                              <button className="btn btn-secondary" style={{ width: 'auto' }} onClick={() => {
                                setSelectedRecord(job);
                                fetchActiveJobParts(job.RECORD_ID);
                                // Default selection to first part
                                setUsagePartId(parts[0]?.PART_ID || '');
                                setShowPartUsageModal(true);
                              }}>
                                Log Spare Parts Used
                              </button>
                              <button className="btn" style={{ width: 'auto' }} onClick={() => {
                                setSelectedRecord(job);
                                setCompleteNotes('');
                                setShowAssignModal(true); // Re-use assign modal style for completeness input
                              }}>
                                Mark Job Completed
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="card">
                    <div className="card-title">Spare Parts Stock View</div>
                    <div className="table-container">
                      <table className="custom-table" style={{ fontSize: '0.85rem' }}>
                        <thead>
                          <tr>
                            <th>Part</th>
                            <th>Stock Count</th>
                          </tr>
                        </thead>
                        <tbody>
                          {parts.map(p => (
                            <tr key={p.PART_ID}>
                              <td>{p.NAME}</td>
                              <td style={{ color: p.STOCK_QUANTITY < 10 ? 'var(--danger)' : 'inherit', fontWeight: p.STOCK_QUANTITY < 10 ? 700 : 'normal' }}>
                                {p.STOCK_QUANTITY}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </>
        )}
      </main>

      {/* -------------------- MODALS -------------------- */}
      
      {/* 1. ADD VEHICLE MODAL */}
      {showVehicleModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Register New Vehicle</h3>
              <button className="modal-close-btn" onClick={() => setShowVehicleModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddVehicle}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Vehicle Number</label>
                  <input className="form-input" type="text" value={vehNum} onChange={(e) => setVehNum(e.target.value)} placeholder="e.g. WP CAB-1234" required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Brand</label>
                    <input className="form-input" type="text" value={vehBrand} onChange={(e) => setVehBrand(e.target.value)} placeholder="e.g. Nissan" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Model</label>
                    <input className="form-input" type="text" value={vehModel} onChange={(e) => setVehModel(e.target.value)} placeholder="e.g. Leaf" required />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Model Year</label>
                    <input className="form-input" type="number" value={vehYear} onChange={(e) => setVehYear(e.target.value)} placeholder="e.g. 2017" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mileage (km)</label>
                    <input className="form-input" type="number" value={vehMileage} onChange={(e) => setVehMileage(e.target.value)} placeholder="e.g. 45000" required />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setShowVehicleModal(false)}>Cancel</button>
                <button className="btn" type="submit">Register Vehicle</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. ADMIN ASSIGN MECHANIC MODAL */}
      {showAssignModal && user?.role === 'admin' && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Confirm Booking & Assign Mechanic</h3>
              <button className="modal-close-btn" onClick={() => setShowAssignModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAssignMechanic}>
              <div className="modal-body">
                <p style={{ marginBottom: '1.25rem', fontSize: '0.95rem' }}>
                  Assigning a mechanic to <strong>{selectedBooking?.CUSTOMER_NAME}</strong>'s booking for <strong>{selectedBooking?.SERVICE_TYPE}</strong>.
                </p>
                <div className="form-group">
                  <label className="form-label">Assign Mechanic</label>
                  <select className="form-select" value={assignMechId} onChange={(e) => setAssignMechId(e.target.value)} required>
                    <option value="">-- Select Available Mechanic --</option>
                    {mechanics.filter(m => m.STATUS === 'Available').map(m => (
                      <option key={m.MECHANIC_ID} value={m.MECHANIC_ID}>{m.NAME} - {m.SPECIALTY}</option>
                    ))}
                  </select>
                  {mechanics.filter(m => m.STATUS === 'Available').length === 0 && (
                    <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.5rem' }}>Warning: No mechanics are currently available.</p>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Flat Service Charge (Rs.)</label>
                  <input className="form-input" type="number" value={assignCharge} onChange={(e) => setAssignCharge(e.target.value)} required />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setShowAssignModal(false)}>Cancel</button>
                <button className="btn" type="submit" disabled={mechanics.filter(m => m.STATUS === 'Available').length === 0}>Confirm Assignment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. MECHANIC LOG SPARE PARTS MODAL */}
      {showPartUsageModal && user?.role === 'mechanic' && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Log Spare Parts Used</h3>
              <button className="modal-close-btn" onClick={() => setShowPartUsageModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
                <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>Record Part Entry</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.75rem', alignItems: 'end' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Spare Part</label>
                    <select className="form-select" style={{ padding: '0.5rem' }} value={usagePartId} onChange={(e) => setUsagePartId(e.target.value)}>
                      {parts.map(p => (
                        <option key={p.PART_ID} value={p.PART_ID}>{p.NAME} (Qty: {p.STOCK_QUANTITY})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Quantity</label>
                    <input className="form-input" style={{ padding: '0.5rem' }} type="number" min="1" value={usageQty} onChange={(e) => setUsageQty(parseInt(e.target.value))} />
                  </div>
                  <button className="btn" style={{ padding: '0.5rem' }} onClick={() => handleRecordPartUsage(selectedRecord.RECORD_ID)}>Add</button>
                </div>
              </div>

              <h4>Recorded Parts for this service:</h4>
              {partsUsage.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>No spare parts logged yet.</p>
              ) : (
                <div className="table-container" style={{ marginTop: '0.75rem' }}>
                  <table className="custom-table" style={{ fontSize: '0.85rem' }}>
                    <thead>
                      <tr>
                        <th>Part</th>
                        <th>Qty</th>
                        <th>Price at Usage</th>
                        <th>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {partsUsage.map((pu, idx) => (
                        <tr key={idx}>
                          <td>{pu.PART_NAME}</td>
                          <td>{pu.QUANTITY}</td>
                          <td>Rs. {pu.PRICE_AT_USAGE.toLocaleString()}</td>
                          <td>Rs. {(pu.QUANTITY * pu.PRICE_AT_USAGE).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn" onClick={() => setShowPartUsageModal(false)}>Close & Back</button>
            </div>
          </div>
        </div>
      )}

      {/* 4. MECHANIC COMPLETE JOB MODAL */}
      {showAssignModal && user?.role === 'mechanic' && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Service Job Completion</h3>
              <button className="modal-close-btn" onClick={() => setShowAssignModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', fontSize: '0.95rem' }}>
                You are marking the service for <strong>{selectedRecord?.CUSTOMER_NAME}</strong>'s <strong>{selectedRecord?.BRAND} {selectedRecord?.MODEL}</strong> as Completed.
              </p>
              <div className="form-group">
                <label className="form-label">Repairs & Checklist Notes</label>
                <textarea className="form-input" rows="4" value={completeNotes} onChange={(e) => setCompleteNotes(e.target.value)} placeholder="Describe work done, testing results, or further issues found..." required />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={() => handleCompleteService(selectedRecord.RECORD_ID)}>Confirm Work Completed</button>
            </div>
          </div>
        </div>
      )}

      {/* 5. CUSTOMER VIEW SERVICE DETAILS / PARTS USED MODAL */}
      {showPartUsageModal && user?.role === 'customer' && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Service Details & Invoice Breakdown</h3>
              <button className="modal-close-btn" onClick={() => setShowPartUsageModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="invoice-details">
                <div className="invoice-row">
                  <span>Service Type:</span>
                  <strong>{selectedRecord?.SERVICE_TYPE}</strong>
                </div>
                <div className="invoice-row">
                  <span>Mechanic:</span>
                  <strong>{selectedRecord?.MECHANIC_NAME}</strong>
                </div>
                <div className="invoice-row">
                  <span>Completion Date:</span>
                  <strong>{selectedRecord?.SERVICE_DATE}</strong>
                </div>
                <div className="invoice-row" style={{ marginTop: '0.5rem' }}>
                  <span>Notes:</span>
                  <span style={{ textAlign: 'right', fontStyle: 'italic', maxWidth: '300px' }}>{selectedRecord?.NOTES}</span>
                </div>
              </div>

              <h4>Bill Items:</h4>
              <div className="invoice-details" style={{ borderStyle: 'solid' }}>
                <div className="invoice-row">
                  <span>Flat Labor Charge:</span>
                  <span>Rs. {selectedRecord?.SERVICE_CHARGE.toLocaleString()}</span>
                </div>
                {invoiceParts.length > 0 && (
                  <>
                    <div style={{ margin: '0.5rem 0', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Used Spare Parts:</div>
                    {invoiceParts.map((p, idx) => (
                      <div className="invoice-row" key={idx} style={{ fontSize: '0.85rem', paddingLeft: '0.5rem' }}>
                        <span>{p.PART_NAME} (x{p.QUANTITY})</span>
                        <span>Rs. {(p.QUANTITY * p.PRICE_AT_USAGE).toLocaleString()}</span>
                      </div>
                    ))}
                    <div className="invoice-row" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                      <span>Parts Subtotal:</span>
                      <span>Rs. {selectedRecord?.PARTS_CHARGE?.toLocaleString()}</span>
                    </div>
                  </>
                )}
                <div className="invoice-row total">
                  <span>TOTAL BILL AMOUNT:</span>
                  <span>Rs. {selectedRecord?.TOTAL_AMOUNT?.toLocaleString()}</span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn" onClick={() => setShowPartUsageModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* 6. CUSTOMER PAYMENT MODAL */}
      {showPayModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Make Invoice Payment</h3>
              <button className="modal-close-btn" onClick={() => setShowPayModal(false)}>✕</button>
            </div>
            <form onSubmit={handlePayInvoice}>
              <div className="modal-body">
                <div className="invoice-details">
                  <div className="invoice-row">
                    <span>Invoice Reference:</span>
                    <strong>#{selectedInvoice?.INVOICE_ID}</strong>
                  </div>
                  <div className="invoice-row">
                    <span>Vehicle No:</span>
                    <strong>{selectedInvoice?.VEHICLE_NUMBER}</strong>
                  </div>
                  <div className="invoice-row total">
                    <span>Amount Due:</span>
                    <span>Rs. {selectedInvoice?.TOTAL_AMOUNT?.toLocaleString()}</span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select className="form-select" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                    <option value="Card">Visa / MasterCard</option>
                    <option value="Cash">Cash at Counter</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount Paid (Rs.)</label>
                  <input className="form-input" type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder={selectedInvoice?.TOTAL_AMOUNT} required />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setShowPayModal(false)}>Cancel</button>
                <button className="btn btn-success" type="submit">Submit Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. ADMIN ADD/EDIT PART INVENTORY MODAL */}
      {showPartModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>{editPartId ? 'Edit Spare Part Details' : 'Add New Spare Part'}</h3>
              <button className="modal-close-btn" onClick={() => setShowPartModal(false)}>✕</button>
            </div>
            <form onSubmit={handlePartInventorySubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Part Name</label>
                  <input className="form-input" type="text" value={partName} onChange={(e) => setPartName(e.target.value)} placeholder="e.g. Brake pads" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Stock Quantity</label>
                  <input className="form-input" type="number" value={partQty} onChange={(e) => setPartQty(e.target.value)} placeholder="e.g. 50" required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Cost Price (Rs.)</label>
                    <input className="form-input" type="number" value={partCost} onChange={(e) => setPartCost(e.target.value)} placeholder="e.g. 4500" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Selling Price (Rs.)</label>
                    <input className="form-input" type="number" value={partSelling} onChange={(e) => setPartSelling(e.target.value)} placeholder="e.g. 6000" required />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setShowPartModal(false)}>Cancel</button>
                <button className="btn" type="submit">{editPartId ? 'Update Stock' : 'Add Part Item'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
