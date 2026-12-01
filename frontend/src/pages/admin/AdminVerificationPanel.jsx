import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  RefreshCw,
  MapPin,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Car,
  Bike,
  Phone,
  User,
  LogOut
} from 'lucide-react';
import {
  fetchAdminVerificationsApi,
  decideAdminVerificationApi
} from '../../services/parkingService';
import './AdminVerificationPanel.css';

export default function AdminVerificationPanel({
  currentUser,
  onNavigateBack,
  onNavigateToLogin,
  onLogout
}) {
  const isAdmin = currentUser?.role === 'admin';

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [items, setItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [hourlyRate, setHourlyRate] = useState(25);
  const [deciding, setDeciding] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  const loadQueue = async (filter = statusFilter) => {
    if (!isAdmin) return;
    try {
      setLoading(true);
      setErrorMsg('');
      const data = await fetchAdminVerificationsApi(filter);
      setCounts(data.counts || { total: 0, pending: 0, approved: 0, rejected: 0 });
      const list = data.verifications || [];
      setItems(list);
      setSelectedItem((prev) => {
        if (!list.length) return null;
        if (prev) {
          const match = list.find((it) => it.id === prev.id);
          if (match) return match;
        }
        return list[0];
      });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load verification requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadQueue(statusFilter);
    }
  }, [isAdmin, statusFilter]);

  useEffect(() => {
    if (selectedItem) {
      setAdminNotes(selectedItem.admin_notes || '');
      setActionMsg('');
    }
  }, [selectedItem?.id]);

  if (!isAdmin) {
    return (
      <div className="admin-panel-container">
        <div className="admin-restricted-card">
          <div className="restricted-icon-wrap">
            <ShieldAlert size={36} />
          </div>
          <h2>Admin Access Required</h2>
          <p>
            This verification panel is strictly restricted to accounts with the <strong>admin</strong> role.
          </p>
          <div className="restricted-actions">
            {onNavigateToLogin && (
              <button type="button" className="btn-admin-primary" onClick={onNavigateToLogin}>
                Sign In as Admin
              </button>
            )}
            {onNavigateBack && (
              <button type="button" className="btn-admin-secondary" onClick={onNavigateBack}>
                Return to Parking Finder
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const handleDecision = async (decision) => {
    if (!selectedItem) return;
    try {
      setDeciding(true);
      setErrorMsg('');
      setActionMsg('');
      const res = await decideAdminVerificationApi(selectedItem.id, {
        decision,
        admin_notes: adminNotes,
        hourly_rate: parseFloat(hourlyRate) || 25
      });
      setActionMsg(res.message || `Request marked as ${decision}.`);
      await loadQueue(statusFilter);
    } catch (err) {
      setErrorMsg(err.message || 'Could not update decision.');
    } finally {
      setDeciding(false);
    }
  };

  const renderStatusPill = (statusVal) => {
    const st = (statusVal || 'PENDING').toUpperCase();
    if (st === 'APPROVED') {
      return (
        <span className="verify-badge approved">
          <CheckCircle2 size={13} /> Approved
        </span>
      );
    }
    if (st === 'REJECTED') {
      return (
        <span className="verify-badge rejected">
          <XCircle size={13} /> Rejected
        </span>
      );
    }
    return (
      <span className="verify-badge pending">
        <Clock size={13} /> Pending Review
      </span>
    );
  };

  return (
    <div className="admin-panel-container">
      <header className="admin-header">
        <div className="admin-header-left">
          {onNavigateBack && (
            <button type="button" className="admin-back-btn" onClick={onNavigateBack}>
              <ArrowLeft size={16} />
              <span>Parking Map</span>
            </button>
          )}
          <div className="admin-role-pill">
            <ShieldCheck size={15} />
            <span>ADMIN ONLY VERIFICATION PANEL</span>
          </div>
          <h1>Parking Space Verification Queue</h1>
          <p className="admin-subtitle">
            Inspect submitted plot images (AI score &gt; 80) and verify their real-world location before publishing.
          </p>
        </div>

        <div className="admin-header-right">
          <div className="admin-user-chip">
            <User size={15} />
            <span>{currentUser.full_name} ({currentUser.email})</span>
          </div>
          <button
            type="button"
            className="admin-refresh-btn"
            onClick={() => loadQueue(statusFilter)}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
          {onLogout && (
            <button type="button" className="admin-logout-btn" onClick={onLogout}>
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          )}
        </div>
      </header>

      <div className="admin-filter-bar">
        {[
          { key: 'ALL', label: `All (${counts.total})` },
          { key: 'PENDING', label: `Pending (${counts.pending})` },
          { key: 'APPROVED', label: `Approved (${counts.approved})` },
          { key: 'REJECTED', label: `Rejected (${counts.rejected})` }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`admin-filter-tab ${statusFilter === tab.key ? 'active' : ''}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="admin-alert error">
          <ShieldAlert size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="admin-empty-state">Loading submitted verification requests...</div>
      ) : items.length === 0 ? (
        <div className="admin-empty-state">
          <ShieldCheck size={36} />
          <h3>No Submissions in "{statusFilter}"</h3>
          <p>Land plots with overall scores above 80 submitted by owners will appear here for verification.</p>
        </div>
      ) : (
        <div className="admin-split-grid">
          {/* Left Queue List */}
          <aside className="admin-queue-list">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`admin-queue-item ${selectedItem?.id === item.id ? 'selected' : ''}`}
                onClick={() => setSelectedItem(item)}
              >
                <div className="queue-thumb-wrap">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.land_title} className="queue-thumb-img" />
                  ) : (
                    <div className="queue-thumb-placeholder">No Img</div>
                  )}
                </div>
                <div className="queue-item-info">
                  <div className="queue-item-top">
                    <strong>{item.land_title}</strong>
                    <span className="queue-score-chip">{item.overall_score}/100</span>
                  </div>
                  <div className="queue-item-loc">
                    <MapPin size={12} />
                    <span>{item.locality} — {item.address}</span>
                  </div>
                  <div className="queue-item-foot">
                    {renderStatusPill(item.verification_status)}
                  </div>
                </div>
              </button>
            ))}
          </aside>

          {/* Right Inspection Detail */}
          {selectedItem && (
            <section className="admin-detail-card">
              <div className="detail-top-row">
                <div>
                  <div className="detail-badges">
                    {renderStatusPill(selectedItem.verification_status)}
                    <span className="detail-score-pill">Overall AI Score: {selectedItem.overall_score}/100</span>
                  </div>
                  <h2>{selectedItem.land_title}</h2>
                  <p className="detail-location-line">
                    <MapPin size={15} />
                    <span>{selectedItem.address}, {selectedItem.locality}, Aizawl</span>
                  </p>
                </div>

                {selectedItem.latitude && selectedItem.longitude && (
                  <a
                    href={`https://www.google.com/maps?q=${selectedItem.latitude},${selectedItem.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="maps-inspect-link"
                  >
                    <ExternalLink size={14} />
                    <span>
                      Verify Location ({Number(selectedItem.latitude).toFixed(4)}, {Number(selectedItem.longitude).toFixed(4)})
                    </span>
                  </a>
                )}
              </div>

              {selectedItem.image_url && (
                <div className="detail-image-box">
                  <img src={selectedItem.image_url} alt={selectedItem.land_title} />
                </div>
              )}

              <div className="detail-specs-grid">
                <div className="spec-tile">
                  <span>Capacity</span>
                  <strong>
                    <Car size={14} /> {selectedItem.estimated_capacity_cars} Car / <Bike size={14} /> {selectedItem.estimated_capacity_bikes} Bike
                  </strong>
                </div>
                <div className="spec-tile">
                  <span>Surface</span>
                  <strong>{selectedItem.surface_condition || 'Detected'}</strong>
                </div>
                <div className="spec-tile">
                  <span>Lighting</span>
                  <strong>{selectedItem.lighting_night_safety || 'Detected'}</strong>
                </div>
                <div className="spec-tile">
                  <span>Rain / Drainage</span>
                  <strong>{selectedItem.water_drainage || 'Detected'}</strong>
                </div>
                <div className="spec-tile">
                  <span>Road &amp; Slope</span>
                  <strong>{selectedItem.road_access_width} | {selectedItem.hill_slope_angle}</strong>
                </div>
                <div className="spec-tile">
                  <span>Owner / Contact</span>
                  <strong>
                    {selectedItem.owner_name || 'Owner'}
                    {selectedItem.contact_phone ? ` (${selectedItem.contact_phone})` : ''}
                  </strong>
                </div>
              </div>

              <div className="detail-decision-box">
                <h3>Admin Verification Decision</h3>

                <div className="decision-inputs-row">
                  <div className="decision-field">
                    <label>Hourly Parking Rate (₹ / hr when approved)</label>
                    <input
                      type="number"
                      min="5"
                      max="500"
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                    />
                  </div>
                  <div className="decision-field wide">
                    <label>Verification Notes</label>
                    <textarea
                      rows="2"
                      placeholder="Add inspection notes for image and location verification..."
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                    />
                  </div>
                </div>

                {actionMsg && (
                  <div className="admin-alert success">
                    <CheckCircle2 size={16} />
                    <span>{actionMsg}</span>
                  </div>
                )}

                <div className="decision-buttons-row">
                  <button
                    type="button"
                    className="btn-approve-verify"
                    onClick={() => handleDecision('APPROVED')}
                    disabled={deciding}
                  >
                    <CheckCircle2 size={16} />
                    <span>{deciding ? 'Saving...' : 'Verify & Approve Listing'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-reject-verify"
                    onClick={() => handleDecision('REJECTED')}
                    disabled={deciding}
                  >
                    <XCircle size={16} />
                    <span>Reject Submission</span>
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
