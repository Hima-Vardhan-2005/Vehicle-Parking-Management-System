import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  Calendar,
  Clock,
  MapPin,
  Car,
  Bike,
  Zap,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  FileText,
  CreditCard,
  Check,
  Ban,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import {
  fetchBookingHistory,
  cancelBookingApi,
  completeBookingApi
} from '../../services/parkingService';
import './BookingHistory.css';

export default function BookingHistoryPage({ onNavigateBack, onNavigateToFinder, currentUser }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL'); // ALL, ACTIVE, COMPLETED, CANCELLED
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadHistory = async () => {
    try {
      setLoading(true);
      const data = await fetchBookingHistory(currentUser?.id || null);
      setBookings(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleCancel = async (booking) => {
    if (!window.confirm(`Are you sure you want to release and cancel reservation ${booking.booking_reference}?`)) {
      return;
    }

    try {
      setActionLoading(booking.id);
      await cancelBookingApi(booking.slot_id);
      setFeedback({ type: 'success', message: `Booking ${booking.booking_reference} cancelled successfully. Slot is now free.` });
      await loadHistory();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to cancel booking' });
    } finally {
      setActionLoading(null);
      setTimeout(() => setFeedback({ type: '', message: '' }), 4000);
    }
  };

  const handleComplete = async (booking) => {
    try {
      setActionLoading(booking.id);
      await completeBookingApi(booking.id);
      setFeedback({ type: 'success', message: `Booking ${booking.booking_reference} marked as completed. Thank you!` });
      await loadHistory();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to complete booking' });
    } finally {
      setActionLoading(null);
      setTimeout(() => setFeedback({ type: '', message: '' }), 4000);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const matchStatus = filterStatus === 'ALL' || b.status === filterStatus;
    const matchQuery =
      (b.booking_reference || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.location_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.locality || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.vehicle_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.slot_number || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchQuery;
  });

  const activeCount = bookings.filter((b) => b.status === 'ACTIVE').length;
  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;
  const totalSpent = bookings.reduce((sum, b) => b.status !== 'CANCELLED' ? sum + (b.total_amount || 0) : sum, 0);

  const formatDateTime = (isoStr) => {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="history-page-container">
      {/* Header */}
      <header className="history-header">
        <div className="header-left">
          {onNavigateBack && (
            <button className="back-btn" onClick={onNavigateBack}>
              <ArrowLeft size={18} />
              <span>Back</span>
            </button>
          )}
          <div className="badge-chip">
            <History size={16} />
            <span>MY PARKING RESERVATIONS</span>
          </div>
          <h1>Booking Activity & Logs</h1>
          <p className="subtitle">
            View all your past and live vehicle parking spot reservations across Aizawl, Mizoram.
          </p>
        </div>

        <div className="header-actions">
          {onNavigateToFinder && (
            <button className="finder-shortcut-btn" onClick={onNavigateToFinder}>
              <Car size={16} />
              <span>Find New Spot</span>
            </button>
          )}
          <button className="refresh-history-btn" onClick={loadHistory} title="Refresh records">
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      {/* Stats Summary Cards */}
      <div className="history-stats-grid">
        <div className="stat-box active-box">
          <div className="stat-icon-wrapper active-icon">
            <Clock size={20} />
          </div>
          <div>
            <span className="stat-number">{activeCount}</span>
            <span className="stat-title">Active Reservations</span>
          </div>
        </div>

        <div className="stat-box completed-box">
          <div className="stat-icon-wrapper completed-icon">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span className="stat-number">{completedCount}</span>
            <span className="stat-title">Completed Trips</span>
          </div>
        </div>

        <div className="stat-box revenue-box">
          <div className="stat-icon-wrapper revenue-icon">
            <CreditCard size={20} />
          </div>
          <div>
            <span className="stat-number">₹{totalSpent}</span>
            <span className="stat-title">Total Parking Paid</span>
          </div>
        </div>

        <div className="stat-box total-box">
          <div className="stat-icon-wrapper total-icon">
            <FileText size={20} />
          </div>
          <div>
            <span className="stat-number">{bookings.length}</span>
            <span className="stat-title">Total Records</span>
          </div>
        </div>
      </div>

      {feedback.message && (
        <div className={`feedback-alert ${feedback.type}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="history-controls">
        <div className="search-bar">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search by Ref ID, Hub name, locality, or plate..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button className="clear-btn" onClick={() => setSearchTerm('')}>×</button>
          )}
        </div>

        <div className="status-tabs">
          {['ALL', 'ACTIVE', 'COMPLETED', 'CANCELLED'].map((st) => (
            <button
              key={st}
              className={`status-tab ${filterStatus === st ? 'active' : ''}`}
              onClick={() => setFilterStatus(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings List / Table */}
      {loading ? (
        <div className="loading-card">
          <RefreshCw className="spin" size={32} />
          <p>Retrieving your parking booking ledger...</p>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="empty-history-card">
          <History size={48} className="empty-icon" />
          <h3>No Booking History Found</h3>
          <p>You haven't made any parking spot reservations matching the selected filter yet.</p>
          {onNavigateToFinder && (
            <button className="btn-explore-spots" onClick={onNavigateToFinder}>
              Explore Aizawl Parking Hubs
            </button>
          )}
        </div>
      ) : (
        <div className="bookings-grid">
          {filteredBookings.map((b) => {
            const isActive = b.status === 'ACTIVE';
            const isCompleted = b.status === 'COMPLETED';
            const isCancelled = b.status === 'CANCELLED';

            return (
              <div key={b.id} className={`booking-ticket-card status-${b.status.toLowerCase()}`}>
                <div className="ticket-header">
                  <div className="ticket-id-section">
                    <span className="ticket-ref-code">{b.booking_reference}</span>
                    <span className="ticket-date">
                      <Calendar size={13} /> {formatDateTime(b.booked_at)}
                    </span>
                  </div>

                  <span className={`ticket-status-pill pill-${b.status.toLowerCase()}`}>
                    {isActive && <Clock size={12} />}
                    {isCompleted && <CheckCircle2 size={12} />}
                    {isCancelled && <XCircle size={12} />}
                    <span>{b.status}</span>
                  </span>
                </div>

                <div className="ticket-main-details">
                  <div className="location-row">
                    <div className="loc-name-group">
                      <h4>{b.location_name}</h4>
                      <span className="loc-address">
                        <MapPin size={13} /> {b.locality}, Aizawl
                      </span>
                    </div>
                    <div className="slot-badge">
                      <span className="slot-title">SLOT</span>
                      <span className="slot-num-display">{b.slot_number}</span>
                      <span className="slot-type-sub">{b.slot_type}</span>
                    </div>
                  </div>

                  <div className="ticket-specs-grid">
                    <div className="spec-item">
                      <span className="spec-label">Vehicle Plate</span>
                      <span className="spec-value plate-number">{b.vehicle_number}</span>
                    </div>
                    <div className="spec-item">
                      <span className="spec-label">Floor / Bay</span>
                      <span className="spec-value">{b.floor || 'Ground'}</span>
                    </div>
                    <div className="spec-item">
                      <span className="spec-label">Duration</span>
                      <span className="spec-value">{b.duration_hours || 2} Hours</span>
                    </div>
                    <div className="spec-item">
                      <span className="spec-label">Fee (₹{b.hourly_rate}/hr)</span>
                      <span className="spec-value amount-paid">₹{b.total_amount}</span>
                    </div>
                  </div>
                </div>

                <div className="ticket-footer">
                  <div className="driver-info">
                    <span className="driver-label">Reserved By:</span>
                    <strong className="driver-name">{b.user_name || 'Driver'}</strong>
                  </div>

                  <div className="ticket-actions">
                    {isActive && (
                      <>
                        <button
                          className="action-btn-release"
                          onClick={() => handleCancel(b)}
                          disabled={actionLoading === b.id}
                        >
                          <Ban size={14} />
                          <span>Cancel / Release</span>
                        </button>
                        <button
                          className="action-btn-complete"
                          onClick={() => handleComplete(b)}
                          disabled={actionLoading === b.id}
                        >
                          <Check size={14} />
                          <span>Mark Finished</span>
                        </button>
                      </>
                    )}
                    {isCompleted && (
                      <span className="completed-stamp">
                        <CheckCircle2 size={14} /> Ended {formatDateTime(b.completed_at)}
                      </span>
                    )}
                    {isCancelled && (
                      <span className="cancelled-stamp">
                        <XCircle size={14} /> Released
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
