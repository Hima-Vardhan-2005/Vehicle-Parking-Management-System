import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Layers,
  Send,
  MapPin,
  Navigation,
  LogIn,
  UserPlus,
  Info,
  Car,
  Bike,
  DollarSign,
  Sun,
  CloudRain,
  Droplets
} from 'lucide-react';
import {
  submitLandAssessmentApi,
  trainLandImageModelApi,
  validateLandImageApi,
  submitLandVerificationApi
} from '../../services/parkingService';
import './LandAssessment.css';

const AIZAWL_LOCALITIES = [
  'Dawrpui',
  'Zarkawt',
  'Khatla',
  'Chanmari',
  'Mission Veng',
  'Bawngkawn',
  'Dinthar',
  'Tuikual',
  'Kulikawn',
  'Ramhlun'
];

export default function LandAssessmentPage({
  currentUser,
  onNavigateBack,
  onNavigateToFinder,
  onNavigateToLogin,
  onNavigateToRegister
}) {
  const fileInputRef = useRef(null);
  const trainedOnUploadRef = useRef(false);

  // Form inputs (only area & inclination asked from user; all other aspects detected from image)
  const [formData, setFormData] = useState({
    approx_area_sqft: 1500,
    hill_slope_angle: 'Gentle (0-10 deg)'
  });

  const [imagePreview, setImagePreview] = useState(null);
  const [areaEdited, setAreaEdited] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [validatingImage, setValidatingImage] = useState(false);
  const [invalidImageAlert, setInvalidImageAlert] = useState(null);
  const uploadSeqRef = useRef(0);
  const [assessmentResult, setAssessmentResult] = useState(() => {
    try {
      const saved = sessionStorage.getItem('pendingLandAssessment');
      if (saved) {
        sessionStorage.removeItem('pendingLandAssessment');
        return JSON.parse(saved);
      }
    } catch {}
    return null;
  });
  const [errorMsg, setErrorMsg] = useState('');

  // Admin Verification submission state (available when overall_score > 80)
  const [verifyLocation, setVerifyLocation] = useState({
    land_title: '',
    locality: 'Dawrpui',
    address: '',
    latitude: '',
    longitude: '',
    owner_name: currentUser?.full_name || '',
    contact_phone: currentUser?.phone || ''
  });
  const [submittingVerify, setSubmittingVerify] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState({ type: '', message: '' });
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);

  useEffect(() => {
    if (!showScoreBreakdown) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowScoreBreakdown(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showScoreBreakdown]);

  useEffect(() => {
    if (currentUser) {
      setVerifyLocation((prev) => ({
        ...prev,
        owner_name: prev.owner_name || currentUser.full_name || '',
        contact_phone: prev.contact_phone || currentUser.phone || ''
      }));
    }
  }, [currentUser]);

  const isAuthenticated = Boolean(currentUser && localStorage.getItem('authToken'));

  const saveAndGoAuth = (navigateFn) => {
    if (assessmentResult) {
      try {
        sessionStorage.setItem('pendingLandAssessment', JSON.stringify(assessmentResult));
      } catch {}
    }
    if (navigateFn) navigateFn();
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'approx_area_sqft') {
      setAreaEdited(true);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg('Image exceeded the 8MB limit. Please choose a smaller file.');
      return;
    }
    setErrorMsg('');
    setInvalidImageAlert(null);
    trainedOnUploadRef.current = false;
    const seq = ++uploadSeqRef.current;

    const reader = new FileReader();
    reader.onloadend = async () => {
      if (uploadSeqRef.current !== seq) return;
      const dataUrl = reader.result;
      setImagePreview(dataUrl);

      try {
        setValidatingImage(true);
        const validation = await validateLandImageApi(dataUrl);
        if (uploadSeqRef.current !== seq) return;

        if (!validation.is_parking_space) {
          const reason =
            validation.reason ||
            'Uploaded image does not appear to be a parking space or land plot.';
          setInvalidImageAlert({
            subject: validation.detected_subject || 'Non-Parking Image',
            reason
          });
          setErrorMsg(reason);
          return;
        }

        // Valid parking space/land image: adapt 4-section model softly in background
        trainLandImageModelApi({
          image_data: dataUrl,
          epochs: 5,
          hill_slope_angle: formData.hill_slope_angle
        })
          .then(() => {
            if (uploadSeqRef.current === seq) {
              trainedOnUploadRef.current = true;
            }
          })
          .catch(() => {});
      } catch {
        // Fallback: server will validate on submit if preflight call could not complete
      } finally {
        if (uploadSeqRef.current === seq) {
          setValidatingImage(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRunAssessment = async (e) => {
    e.preventDefault();
    if (!imagePreview) {
      setErrorMsg('Please upload a parking plot photo.');
      return;
    }
    if (validatingImage) {
      setErrorMsg('Checking uploaded image... please wait a moment.');
      return;
    }
    if (invalidImageAlert) {
      setErrorMsg(invalidImageAlert.reason);
      return;
    }

    try {
      setAnalyzing(true);
      setErrorMsg('');

      const payload = {
        approx_area_sqft: parseFloat(formData.approx_area_sqft) || 1500,
        area_user_provided: areaEdited,
        hill_slope_angle: formData.hill_slope_angle,
        image_url: imagePreview,
        image_urls: [imagePreview],
        capture_mode: 'auto',
        train_on_upload: !trainedOnUploadRef.current
      };

      const res = await submitLandAssessmentApi(payload);
      setAssessmentResult(res.assessment);
    } catch (err) {
      const msg = err.message || 'Failed to analyze land feasibility';
      setErrorMsg(msg);
      if (err.status === 422) {
        setInvalidImageAlert({
          subject: 'Not a Parking Space',
          reason: msg
        });
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const resetForm = () => {
    uploadSeqRef.current += 1;
    setAssessmentResult(null);
    setImagePreview(null);
    setAreaEdited(false);
    setInvalidImageAlert(null);
    setValidatingImage(false);
    setErrorMsg('');
    setVerifyFeedback({ type: '', message: '' });
    trainedOnUploadRef.current = false;
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setVerifyFeedback({ type: 'error', message: 'Geolocation is not supported by this browser.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setVerifyLocation((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6)
        }));
        setVerifyFeedback({ type: '', message: '' });
      },
      () => {
        setVerifyFeedback({ type: 'error', message: 'Could not read GPS location. Enter address or coordinates manually.' });
      }
    );
  };

  const handleSubmitToAdmin = async (e) => {
    e.preventDefault();
    if (!assessmentResult || (assessmentResult.overall_score || 0) < 70) return;

    if (!verifyLocation.land_title.trim() || !verifyLocation.address.trim()) {
      setVerifyFeedback({ type: 'error', message: 'Please enter a site name and full address before sending to Admin.' });
      return;
    }

    try {
      setSubmittingVerify(true);
      setVerifyFeedback({ type: '', message: '' });
      const res = await submitLandVerificationApi(assessmentResult.id, {
        land_title: verifyLocation.land_title.trim(),
        locality: verifyLocation.locality,
        address: verifyLocation.address.trim(),
        latitude: verifyLocation.latitude !== '' ? parseFloat(verifyLocation.latitude) : null,
        longitude: verifyLocation.longitude !== '' ? parseFloat(verifyLocation.longitude) : null,
        owner_name: verifyLocation.owner_name.trim() || undefined,
        contact_phone: verifyLocation.contact_phone.trim() || undefined
      });
      setAssessmentResult((prev) => ({
        ...prev,
        ...res.assessment
      }));
      setVerifyFeedback({
        type: 'success',
        message: 'Sent! Image and location submitted to the Admin Verification Panel.'
      });
    } catch (err) {
      setVerifyFeedback({ type: 'error', message: err.message || 'Submission failed' });
    } finally {
      setSubmittingVerify(false);
    }
  };

  return (
    <div className="land-page-container">
      {/* Top Page Header */}
      <header className="land-header">
        <div className="header-left-col">
          {onNavigateBack && (
            <button className="back-btn" onClick={onNavigateBack}>
              <ArrowLeft size={18} />
              <span>Back</span>
            </button>
          )}
          <div className="badge-ai-eval">
            <Sparkles size={16} />
            <span>AI LAND FEASIBILITY INSPECTOR</span>
          </div>
          <h1>Rent Your Land as Public Parking</h1>
          <p className="subtitle">
            Upload a plot photo to analyze road accessibility, hill gradients, drainage, and capacity factors required by Aizawl municipal parking guidelines.
          </p>
        </div>

        {onNavigateToFinder && (
          <button className="goto-finder-btn" onClick={onNavigateToFinder}>
            <Car size={16} />
            <span>View Public Parking Map</span>
          </button>
        )}
      </header>

      {/* Main Container - Left: Input Form / Upload, Right: Detailed Factor Assessment */}
      {!assessmentResult ? (
        <form onSubmit={handleRunAssessment} className="land-input-layout">
          {/* Left Column: Image Upload & Visual Preview */}
          <div className="image-upload-card">
            <h3 className="section-title">
              <ImageIcon size={18} /> 1. Upload Land / Plot Photo
            </h3>
            <p className="section-desc">
              Take or attach a single clear photo of your parking space, driveway, or vacant plot.
            </p>

            <div
              className={`upload-dropzone ${imagePreview ? 'has-image' : ''} ${invalidImageAlert ? 'is-invalid' : ''}`}
              onClick={() => fileInputRef.current?.click()}
            >
              {imagePreview ? (
                <div className="preview-wrapper">
                  <img src={imagePreview} alt="Land preview" className="land-preview-img" />
                  {validatingImage && (
                    <div className="upload-checking-pill">
                      <Sparkles size={14} />
                      <span>Verifying parking space...</span>
                    </div>
                  )}
                  {invalidImageAlert && (
                    <div className="invalid-image-badge">
                      <AlertTriangle size={16} />
                      <span>Not a Parking Space ({invalidImageAlert.subject})</span>
                    </div>
                  )}
                  <div className="preview-overlay">
                    <UploadCloud size={24} />
                    <span>Click to Change Photo</span>
                  </div>
                </div>
              ) : (
                <div className="dropzone-placeholder">
                  <div className="cloud-icon-circle">
                    <UploadCloud size={32} />
                  </div>
                  <h4>Upload Parking Plot Photo</h4>
                  <p>Attach a single clear photo of your parking space or vacant land.</p>
                  <button type="button" className="browse-files-btn">
                    Browse File
                  </button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
            </div>

            {invalidImageAlert && (
              <div className="non-parking-alert-banner" role="alert">
                <AlertTriangle size={18} />
                <div>
                  <strong>Not a valid parking space image.</strong>{' '}
                  <span>{invalidImageAlert.reason}</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Area & Inclination Only */}
          <div className="land-factors-card">
            <h3 className="section-title">
              <Layers size={18} /> 2. Area &amp; Inclination
            </h3>
            <p className="section-desc">
              Enter your plot area and ground slope. Sanitation, lighting, rain protection, surface condition, drainage, road access, and boundary security are detected automatically from your uploaded image.
            </p>

            <div className="form-fields-grid">
              <div className="field-group full-width">
                <label>Approx. Area (Square Feet) *</label>
                <input
                  type="number"
                  name="approx_area_sqft"
                  min="200"
                  max="50000"
                  step="50"
                  value={formData.approx_area_sqft}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="field-group full-width">
                <label>Inclination / Hill Slope *</label>
                <select
                  name="hill_slope_angle"
                  value={formData.hill_slope_angle}
                  onChange={handleInputChange}
                >
                  <option value="Gentle (0-10 deg)">Flat or Gentle Incline (0-10°)</option>
                  <option value="Moderate Slope (10-25 deg)">Moderate Slope (10-25°)</option>
                  <option value="Steep Hill Grade (> 25 deg)">Steep Hill Terrace (&gt; 25°)</option>
                </select>
              </div>
            </div>

            {errorMsg && (
              <div className="error-alert" role="alert">
                <AlertTriangle size={18} />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="analyze-submit-btn"
              disabled={analyzing || validatingImage || Boolean(invalidImageAlert)}
            >
              <Sparkles size={18} />
              <span>
                {analyzing
                  ? 'Evaluating Image & Capacity...'
                  : validatingImage
                    ? 'Verifying Parking Space Image...'
                    : invalidImageAlert
                      ? 'Upload a Valid Parking Space to Continue'
                      : 'Check Feasibility & Rent Potential'}
              </span>
            </button>
          </div>
        </form>
      ) : (
        /* Detailed Feasibility Result Report */
        <div className="assessment-result-layout">
          {/* Top Score Banner */}
          <div className="result-hero-card">
            <div className="hero-left">
              <span className="analysis-tag">VERDICT REPORT</span>
              <h2>{assessmentResult.land_title || 'Parking Space Assessment'}</h2>
              <p className="result-address">
                <span>Inclination: {assessmentResult.hill_slope_angle || formData.hill_slope_angle}</span>
              </p>

              <div className="verdict-chip-row">
                <span className={`verdict-pill ${assessmentResult.overall_score >= 70 ? 'high' : 'medium'}`}>
                  <CheckCircle2 size={16} />
                  <span>{assessmentResult.viability_verdict}</span>
                </span>
                <span className="area-badge">
                  {assessmentResult.approx_area_sqft} sq.ft Total Space
                </span>
              </div>
            </div>

            <div
              className={`score-dial-anchor ${showScoreBreakdown ? 'is-open' : ''}`}
              onMouseEnter={() => setShowScoreBreakdown(true)}
              onMouseLeave={() => setShowScoreBreakdown(false)}
              onFocus={() => setShowScoreBreakdown(true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) {
                  setShowScoreBreakdown(false);
                }
              }}
            >
              <button
                type="button"
                className="hero-score-dial"
                aria-expanded={showScoreBreakdown}
                aria-describedby="scoreBreakdownTooltip"
                onClick={() => setShowScoreBreakdown((prev) => !prev)}
              >
                <div className="score-circle">
                  <span className="score-num">{assessmentResult.overall_score}</span>
                  <span className="score-scale">/100</span>
                </div>
                <span className="score-label">Public Parking Viability Score</span>
                <span className="score-hover-hint">
                  <Info size={12} />
                  <span>Hover for calculation</span>
                </span>
              </button>

              {(() => {
                const bd = assessmentResult.score_breakdown;
                const fs = assessmentResult.four_sections;
                const fourAvg =
                  bd?.four_section_avg ??
                  (fs
                    ? Number(
                        (
                          ((fs.sanitation?.score || 0) +
                            (fs.lighting?.score || 0) +
                            (fs.security_from_rain?.score || 0) +
                            (fs.other?.score || 0)) /
                          4
                        ).toFixed(1)
                      )
                    : null);
                const siteScore = bd?.site_factor_score ?? assessmentResult.overall_score;
                const siteWt = bd?.site_weight_pct ?? (fourAvg !== null ? 55 : 100);
                const secWt = bd?.section_weight_pct ?? (fourAvg !== null ? 45 : 0);

                return (
                  <div
                    id="scoreBreakdownTooltip"
                    role="tooltip"
                    className={`score-breakdown-popover ${showScoreBreakdown ? 'visible' : ''}`}
                  >
                    <div className="breakdown-head">
                      <strong>Overall Score Calculation</strong>
                      <span>Threshold: 70+</span>
                    </div>

                    <div className="breakdown-group">
                      <div className="breakdown-row">
                        <span>Base Land Score</span>
                        <strong>{bd?.base_score ?? 100}</strong>
                      </div>
                      {bd?.vision_composite != null && (
                        <div className="breakdown-row">
                          <span>After AI Vision Blend (60/40)</span>
                          <strong>{bd.after_vision_score} (CV: {bd.vision_composite})</strong>
                        </div>
                      )}
                      {bd?.adjustments?.map((adj, idx) => (
                        <div key={idx} className="breakdown-row sub">
                          <span>{adj.label} ({adj.detail.split('(')[0].trim()})</span>
                          <strong className={adj.impact < 0 ? 'neg' : 'ok'}>
                            {adj.impact === 0 ? '0' : adj.impact}
                          </strong>
                        </div>
                      ))}
                      <div className="breakdown-row total">
                        <span>Site &amp; Vision Subtotal ({siteWt}%)</span>
                        <strong>{siteScore}</strong>
                      </div>
                    </div>

                    {fourAvg !== null && (
                      <div className="breakdown-group">
                        <div className="breakdown-mini-grid">
                          <span>Sanitation: <strong>{fs?.sanitation?.score ?? bd?.four_section_scores?.sanitation}</strong></span>
                          <span>Lighting: <strong>{fs?.lighting?.score ?? bd?.four_section_scores?.lighting}</strong></span>
                          <span>Rain Sec.: <strong>{fs?.security_from_rain?.score ?? bd?.four_section_scores?.security_from_rain}</strong></span>
                          <span>Other: <strong>{fs?.other?.score ?? bd?.four_section_scores?.other}</strong></span>
                        </div>
                        <div className="breakdown-row total">
                          <span>4-Section Avg ({secWt}%)</span>
                          <strong>{fourAvg}</strong>
                        </div>
                      </div>
                    )}

                    <div className="breakdown-formula">
                      {fourAvg !== null
                        ? `(${siteScore} × 0.55) + (${fourAvg} × 0.45) = ${assessmentResult.overall_score}/100`
                        : `Final Score = ${assessmentResult.overall_score}/100`}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* AI Computed Dimensions Banner */}
          {assessmentResult.ai_vision_models?.image_dimensions_calculated && (
            <div className="ai-dimensions-banner" style={{
              background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9), rgba(15, 23, 42, 0.95))',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              borderRadius: '16px',
              padding: '18px 24px',
              marginBottom: '20px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '20px',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)'
            }}>
              <div>
                <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', color: '#60a5fa', fontWeight: 'bold' }}>
                  AI Computer-Vision Physical Dimensions
                </span>
                <h3 style={{ margin: '4px 0', fontSize: '20px', color: '#f8fafc' }}>
                  {assessmentResult.ai_vision_models.image_dimensions_calculated.length_ft} ft × {assessmentResult.ai_vision_models.image_dimensions_calculated.width_ft} ft
                  <span style={{ fontSize: '14px', color: '#94a3b8', fontWeight: 'normal', marginLeft: '10px' }}>
                    ({assessmentResult.ai_vision_models.image_dimensions_calculated.length_meters}m × {assessmentResult.ai_vision_models.image_dimensions_calculated.width_meters}m)
                  </span>
                </h3>
                <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1' }}>
                  Usable Plot Area: <strong style={{ color: '#38bdf8' }}>{assessmentResult.computed_area_sqft || assessmentResult.ai_vision_models.image_dimensions_calculated.calculated_area_sqft} sq.ft</strong> ({assessmentResult.ai_vision_models.image_dimensions_calculated.calculated_area_sqm} m²)
                </p>
              </div>

              <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                <div style={{ background: 'rgba(59, 130, 246, 0.15)', padding: '8px 14px', borderRadius: '10px', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                  <span style={{ display: 'block', fontSize: '11px', color: '#93c5fd' }}>Aspect Ratio</span>
                  <strong style={{ fontSize: '14px', color: '#ffffff' }}>{assessmentResult.ai_vision_models.image_dimensions_calculated.aspect_ratio} : 1</strong>
                </div>
                <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '8px 14px', borderRadius: '10px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                  <span style={{ display: 'block', fontSize: '11px', color: '#6ee7b7' }}>Calibration Method</span>
                  <strong style={{ fontSize: '13px', color: '#ffffff' }}>{assessmentResult.ai_vision_models.image_dimensions_calculated.calibration_method}</strong>
                </div>
              </div>
            </div>
          )}

          {/* Key Metrics Strip (Cars, Bikes, Revenue) */}
          <div className="metrics-strip">
            <div className="metric-box car-box">
              <div className="metric-icon car-bg">
                <Car size={24} />
              </div>
              <div>
                <span className="metric-value">
                  {assessmentResult.estimated_capacity_cars} {assessmentResult.estimated_capacity_cars === 1 ? 'Car' : 'Cars'}
                </span>
                <span className="metric-sub">Estimated 4-Wheeler Bays</span>
              </div>
            </div>

            <div className="metric-box bike-box">
              <div className="metric-icon bike-bg">
                <Bike size={24} />
              </div>
              <div>
                <span className="metric-value">
                  {assessmentResult.estimated_capacity_bikes} {assessmentResult.estimated_capacity_bikes === 1 ? 'Bike' : 'Bikes'}
                </span>
                <span className="metric-sub">Dedicated 2-Wheeler Bays</span>
              </div>
            </div>

            <div className="metric-box revenue-box">
              <div className="metric-icon rev-bg">
                <DollarSign size={24} />
              </div>
              <div>
                <span className="metric-value">₹{assessmentResult.estimated_monthly_revenue.toLocaleString('en-IN')}/mo</span>
                <span className="metric-sub">Estimated Monthly Gross Earnings</span>
              </div>
            </div>
          </div>

          {/* 4-SECTION ASSESSMENT OUTPUT: Sanitation, Lighting, Security from Rain, Other */}
          <div className="four-sections-header">
            <h3>4-Section Parking Land Evaluation</h3>
            <p>AI-trained inspection output across Sanitation, Lighting, Security from Rain, and Other criteria.</p>
          </div>

          <div className="four-sections-grid">
            {[
              { key: 'sanitation', defaultTitle: 'Sanitation', Icon: Droplets, accent: 'sanitation' },
              { key: 'lighting', defaultTitle: 'Lighting', Icon: Sun, accent: 'lighting' },
              { key: 'security_from_rain', defaultTitle: 'Security from Rain', Icon: CloudRain, accent: 'rain' },
              { key: 'other', defaultTitle: 'Other', Icon: ShieldCheck, accent: 'other' }
            ].map(({ key, defaultTitle, Icon, accent }) => {
              const sec = assessmentResult.four_sections?.[key] || {
                title: defaultTitle,
                score: assessmentResult.overall_score || 75,
                status: 'Evaluated',
                summary: 'Evaluated against site attributes and uploaded land imagery.',
                metrics: [],
                recommendations: []
              };
              const barColor = sec.score >= 78 ? '#16a34a' : sec.score >= 58 ? '#d97706' : '#dc2626';

              return (
                <div key={key} className={`section-eval-card section-${accent}`}>
                  <div className="section-eval-head">
                    <div className="section-eval-title-group">
                      <div className={`section-eval-icon icon-${accent}`}>
                        <Icon size={20} />
                      </div>
                      <div>
                        <h4>{sec.title || defaultTitle}</h4>
                        <span className="section-eval-status">{sec.status}</span>
                      </div>
                    </div>
                    <div className="section-eval-score" style={{ color: barColor }}>
                      <strong>{sec.score}</strong>
                      <span>/100</span>
                    </div>
                  </div>

                  <div className="factor-meter-bg">
                    <div
                      className="factor-meter-fill"
                      style={{ width: `${sec.score}%`, backgroundColor: barColor }}
                    ></div>
                  </div>

                  <p className="section-eval-summary">{sec.summary}</p>

                  {sec.metrics && sec.metrics.length > 0 && (
                    <div className="section-eval-metrics">
                      {sec.metrics.map((m, idx) => (
                        <div key={idx} className="section-metric-chip">
                          <span>{m.label}</span>
                          <strong>{m.value}</strong>
                        </div>
                      ))}
                    </div>
                  )}

                  {sec.recommendations && sec.recommendations.length > 0 && (
                    <div className="section-eval-recs">
                      <span className="section-recs-label">Recommendations</span>
                      <ul>
                        {sec.recommendations.map((rec, idx) => (
                          <li key={idx}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Inspected Plot Snapshot & Onboarding Actions */}
          <div className="result-footer-grid">
            {assessmentResult.image_url && (
              <div className="factors-breakdown-card">
                <h3>Inspected Plot Snapshot</h3>
                <div className="inspected-photo-card" style={{ maxHeight: '240px' }}>
                  <img src={assessmentResult.image_url} alt="Inspected Plot" className="inspected-img" style={{ height: '240px' }} />
                  <div className="inspected-tag">Trained &amp; Evaluated Plot Image</div>
                </div>
              </div>
            )}

            <div className="recommendations-card" style={{ gridColumn: assessmentResult.image_url ? 'auto' : '1 / -1' }}>
              <div className="onboarding-action-box" style={{ marginTop: 0 }}>
                {assessmentResult.overall_score >= 70 ? (
                  assessmentResult.submitted_for_verification ? (
                    <div className="verification-submitted-box">
                      <div className="verification-status-pill">
                        <CheckCircle2 size={18} />
                        <span>
                          Sent to Admin for Verification ({assessmentResult.verification_status || 'PENDING'})
                        </span>
                      </div>
                      <p className="verification-loc-summary">
                        <MapPin size={14} />
                        <span>
                          <strong>{assessmentResult.land_title}</strong> — {assessmentResult.address}, {assessmentResult.locality}
                          {assessmentResult.latitude && assessmentResult.longitude
                            ? ` (${Number(assessmentResult.latitude).toFixed(4)}, ${Number(assessmentResult.longitude).toFixed(4)})`
                            : ''}
                        </span>
                      </p>
                      <div className="cta-actions-row">
                        <button type="button" className="btn-test-another" onClick={resetForm}>
                          Assess Another Plot
                        </button>
                      </div>
                    </div>
                  ) : !isAuthenticated ? (
                    <div className="verification-submitted-box">
                      <h4>Register or Login to Send Details</h4>
                      <p>
                        Your plot scored <strong>{assessmentResult.overall_score}/100</strong> and qualifies for Admin verification. Please register or sign in before sending your location and image details.
                      </p>
                      <div className="cta-actions-row">
                        <button
                          type="button"
                          className="btn-save-listing"
                          onClick={() => saveAndGoAuth(onNavigateToLogin)}
                        >
                          <LogIn size={15} />
                          <span>Login to Continue</span>
                        </button>
                        <button
                          type="button"
                          className="btn-gps-fill"
                          onClick={() => saveAndGoAuth(onNavigateToRegister)}
                        >
                          <UserPlus size={15} />
                          <span>Register Account</span>
                        </button>
                        <button type="button" className="btn-test-another" onClick={resetForm}>
                          Assess Another Plot
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitToAdmin} className="admin-verify-form">
                      <h4>Eligible for Admin Verification (Score {assessmentResult.overall_score} ≥ 70)</h4>
                      <p>
                        Signed in as <strong>{currentUser.full_name}</strong>. Add your parking location details to send this image and location to Admin.
                      </p>

                      <div className="verify-form-grid">
                        <div className="field-group full-width">
                          <label>Parking Location Name *</label>
                          <input
                            type="text"
                            placeholder="e.g. Dawrpui Covered Bay"
                            value={verifyLocation.land_title}
                            onChange={(e) => setVerifyLocation((p) => ({ ...p, land_title: e.target.value }))}
                            required
                          />
                        </div>

                        <div className="field-group">
                          <label>Locality *</label>
                          <select
                            value={verifyLocation.locality}
                            onChange={(e) => setVerifyLocation((p) => ({ ...p, locality: e.target.value }))}
                          >
                            {AIZAWL_LOCALITIES.map((loc) => (
                              <option key={loc} value={loc}>{loc}</option>
                            ))}
                          </select>
                        </div>

                        <div className="field-group">
                          <label>Contact Phone</label>
                          <input
                            type="text"
                            placeholder="e.g. +91 98620 XXXXX"
                            value={verifyLocation.contact_phone}
                            onChange={(e) => setVerifyLocation((p) => ({ ...p, contact_phone: e.target.value }))}
                          />
                        </div>

                        <div className="field-group full-width">
                          <label>Full Address / Landmark *</label>
                          <input
                            type="text"
                            placeholder="e.g. Near Millennium Centre, Main Road, Aizawl"
                            value={verifyLocation.address}
                            onChange={(e) => setVerifyLocation((p) => ({ ...p, address: e.target.value }))}
                            required
                          />
                        </div>

                        <div className="field-group">
                          <label>Latitude (Optional)</label>
                          <input
                            type="number"
                            step="any"
                            placeholder="23.7315"
                            value={verifyLocation.latitude}
                            onChange={(e) => setVerifyLocation((p) => ({ ...p, latitude: e.target.value }))}
                          />
                        </div>

                        <div className="field-group">
                          <label>Longitude (Optional)</label>
                          <input
                            type="number"
                            step="any"
                            placeholder="92.7179"
                            value={verifyLocation.longitude}
                            onChange={(e) => setVerifyLocation((p) => ({ ...p, longitude: e.target.value }))}
                          />
                        </div>
                      </div>

                      {verifyFeedback.message && (
                        <div className={verifyFeedback.type === 'error' ? 'error-alert' : 'verification-status-pill'}>
                          {verifyFeedback.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
                          <span>{verifyFeedback.message}</span>
                        </div>
                      )}

                      <div className="cta-actions-row">
                        <button type="button" className="btn-gps-fill" onClick={handleDetectGps}>
                          <Navigation size={15} />
                          <span>Use Current GPS</span>
                        </button>
                        <button type="submit" className="btn-save-listing" disabled={submittingVerify}>
                          <Send size={15} />
                          <span>{submittingVerify ? 'Sending to Admin...' : 'Send to Admin Verification'}</span>
                        </button>
                        <button type="button" className="btn-test-another" onClick={resetForm}>
                          Assess Another Plot
                        </button>
                      </div>
                    </form>
                  )
                ) : (
                  <>
                    <h4>Not Eligible for Admin Verification Yet</h4>
                    <p>
                      Overall score is <strong>{assessmentResult.overall_score}/100</strong>. A score of at least <strong>70</strong> is required before sending the plot image and location to Admin for verification.
                    </p>
                    <div className="cta-actions-row">
                      <button type="button" className="btn-test-another" onClick={resetForm}>
                        Assess Another Plot
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
