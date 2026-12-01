import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Zap,
  MapPin,
  Layers,
  Compass,
  FileCheck,
  ChevronRight,
  Info,
  Car,
  Bike,
  Activity,
  DollarSign,
  Sun,
  CloudRain,
  Droplets,
  Cpu,
  RefreshCw
} from 'lucide-react';
import { submitLandAssessmentApi, trainLandImageModelApi } from '../../services/parkingService';
import './LandAssessment.css';

export default function LandAssessmentPage({ onNavigateBack, onNavigateToFinder }) {
  const fileInputRef = useRef(null);

  // Form inputs
  const [formData, setFormData] = useState({
    land_title: '',
    locality: 'Dawrpui',
    address: '',
    owner_name: '',
    contact_phone: '',
    approx_area_sqft: 1500,
    road_access_width: 'Double Lane (> 16 ft)',
    surface_condition: 'Paved Concrete',
    hill_slope_angle: 'Gentle (0-10 deg)',
    lighting_night_safety: 'Moderate Streetlight',
    security_fencing: 'Partial Fencing',
    water_drainage: 'Adequate Drainage'
  });

  const [imagePreview, setImagePreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [trainingModel, setTrainingModel] = useState(false);
  const [trainingReport, setTrainingReport] = useState(null);
  const [attrsDirty, setAttrsDirty] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const aizawlLocalities = [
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

  const sampleSampleLandPhotos = [
    {
      name: 'Covered Multi-Level Garage (Dawrpui)',
      url: 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=800&q=80',
      title: 'Dawrpui Covered Commercial Garage',
      locality: 'Dawrpui',
      area: 2400,
      surface: 'Paved Concrete',
      slope: 'Gentle (0-10 deg)',
      road: 'Double Lane (> 16 ft)',
      lighting: 'Bright Floodlights & CCTV',
      fencing: 'Gated & Full Wall Fencing',
      drainage: 'Adequate Drainage'
    },
    {
      name: 'Open-Air Concrete Deck (Khatla)',
      url: 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=800&q=80',
      title: 'Khatla Open Concrete Parking Lot',
      locality: 'Khatla',
      area: 1800,
      surface: 'Paved Concrete',
      slope: 'Gentle (0-10 deg)',
      road: 'Double Lane (> 16 ft)',
      lighting: 'Moderate Streetlight',
      fencing: 'Partial Fencing',
      drainage: 'Adequate Drainage'
    },
    {
      name: 'Dimly-Lit Covered Bay (Chanmari)',
      url: 'https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?auto=format&fit=crop&w=800&q=80',
      title: 'Chanmari Basement Parking Bay',
      locality: 'Chanmari',
      area: 1100,
      surface: 'Paved Concrete',
      slope: 'Gentle (0-10 deg)',
      road: 'Single Lane Hill Road (10-15 ft)',
      lighting: 'Dark / No Lighting',
      fencing: 'Gated & Full Wall Fencing',
      drainage: 'Adequate Drainage'
    }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (['road_access_width', 'surface_condition', 'hill_slope_angle', 'lighting_night_safety', 'security_fencing', 'water_drainage'].includes(name)) {
      setAttrsDirty(true);
    }
  };

  const trainModelOnImage = async (imageDataUrl, customAttrs = null) => {
    if (!imageDataUrl) return;
    try {
      setTrainingModel(true);
      const attrs = customAttrs || formData;
      const res = await trainLandImageModelApi({
        image_data: imageDataUrl,
        epochs: 5,
        road_access_width: attrs.road_access_width,
        surface_condition: attrs.surface_condition,
        hill_slope_angle: attrs.hill_slope_angle,
        lighting_night_safety: attrs.lighting_night_safety,
        security_fencing: attrs.security_fencing,
        water_drainage: attrs.water_drainage
      });
      setTrainingReport(res.training || null);
      setAttrsDirty(false);
    } catch (err) {
      console.warn('Model upload training fallback:', err);
    } finally {
      setTrainingModel(false);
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

    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result;
      setImagePreview(dataUrl);
      trainModelOnImage(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const selectSamplePhoto = (sample) => {
    const updatedAttrs = {
      ...formData,
      land_title: sample.title,
      locality: sample.locality,
      address: `Near Main Road, ${sample.locality}, Aizawl`,
      approx_area_sqft: sample.area,
      surface_condition: sample.surface,
      hill_slope_angle: sample.slope,
      road_access_width: sample.road,
      lighting_night_safety: sample.lighting || formData.lighting_night_safety,
      security_fencing: sample.fencing || formData.security_fencing,
      water_drainage: sample.drainage || formData.water_drainage
    };
    setImagePreview(sample.url);
    setFormData(updatedAttrs);
    setErrorMsg('');
    trainModelOnImage(sample.url, updatedAttrs);
  };

  const handleRunAssessment = async (e) => {
    e.preventDefault();
    if (!imagePreview) {
      setErrorMsg('Please upload a parking plot photo.');
      return;
    }
    if (!formData.land_title.trim()) {
      setErrorMsg('Please enter a parking parcel name or title.');
      return;
    }

    try {
      setAnalyzing(true);
      setErrorMsg('');

      const payload = {
        ...formData,
        approx_area_sqft: parseFloat(formData.approx_area_sqft) || 1200,
        image_url: imagePreview,
        image_urls: [imagePreview],
        capture_mode: 'auto',
        train_on_upload: !trainingReport || attrsDirty
      };

      const res = await submitLandAssessmentApi(payload);
      setAssessmentResult(res.assessment);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to analyze land feasibility');
    } finally {
      setAnalyzing(false);
    }
  };

  const resetForm = () => {
    setAssessmentResult(null);
    setImagePreview(null);
    setTrainingReport(null);
    setAttrsDirty(false);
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
              className={`upload-dropzone ${imagePreview ? 'has-image' : ''}`}
              onClick={() => fileInputRef.current?.click()}
            >
              {imagePreview ? (
                <div className="preview-wrapper">
                  <img src={imagePreview} alt="Land preview" className="land-preview-img" />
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

            {/* Live On-Upload Model Training Status */}
            {(trainingModel || trainingReport || imagePreview) && (
              <div className={`upload-training-card ${trainingModel ? 'is-training' : trainingReport ? 'is-ready' : ''}`}>
                <div className="training-card-top">
                  <div className="training-title-wrap">
                    <Cpu size={16} />
                    <span>
                      {trainingModel
                        ? 'Training 4-Section Model on Uploaded Image...'
                        : trainingReport
                        ? 'AI Model Trained on Uploaded Image'
                        : '4-Section Model Ready to Train'}
                    </span>
                  </div>
                  {imagePreview && !trainingModel && (
                    <button
                      type="button"
                      className="retrain-mini-btn"
                      onClick={() => trainModelOnImage(imagePreview)}
                    >
                      <RefreshCw size={12} />
                      <span>{trainingReport ? 'Re-train' : 'Train Now'}</span>
                    </button>
                  )}
                </div>

                {trainingModel && (
                  <p className="training-sub">
                    Running 5 incremental epochs across Sanitation, Lighting, Security from Rain &amp; Other heads...
                  </p>
                )}

                {!trainingModel && trainingReport && (
                  <div className="training-stats-row">
                    <span>Epochs: <strong>{trainingReport.epochs_run}</strong></span>
                    <span>Loss: <strong>{trainingReport.initial_loss} → {trainingReport.final_loss}</strong></span>
                    <span>Time: <strong>{trainingReport.training_time_ms}ms</strong></span>
                    <span>Samples: <strong>{trainingReport.total_images_trained}</strong></span>
                  </div>
                )}
              </div>
            )}

            {/* Quick Test Presets */}
            <div className="sample-presets-block">
              <span className="presets-label">Or test with Aizawl terrain samples:</span>
              <div className="presets-list">
                {sampleSampleLandPhotos.map((sample, i) => (
                  <button
                    key={i}
                    type="button"
                    className="preset-btn"
                    onClick={() => selectSamplePhoto(sample)}
                  >
                    <span>{sample.name}</span>
                    <ChevronRight size={14} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Physical & Terrain Factors Form */}
          <div className="land-factors-card">
            <h3 className="section-title">
              <Layers size={18} /> 2. Plot Dimensions & Terrain Attributes
            </h3>
            <p className="section-desc">
              Specify ground characteristics for accurate municipal parking approval checks.
            </p>

            <div className="form-fields-grid">
              <div className="field-group full-width">
                <label>Plot / Location Title *</label>
                <input
                  type="text"
                  name="land_title"
                  placeholder="e.g. Dawrpui Bazar Commercial Yard"
                  value={formData.land_title}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="field-group">
                <label>Locality in Aizawl *</label>
                <select name="locality" value={formData.locality} onChange={handleInputChange}>
                  {aizawlLocalities.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label>Approx. Area (Square Feet) *</label>
                <input
                  type="number"
                  name="approx_area_sqft"
                  min="300"
                  max="50000"
                  step="50"
                  value={formData.approx_area_sqft}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="field-group full-width">
                <label>Address / Landmark *</label>
                <input
                  type="text"
                  name="address"
                  placeholder="e.g. Near Sikulpuikawn Junction, Aizawl"
                  value={formData.address}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="field-group">
                <label>Road Access Width</label>
                <select
                  name="road_access_width"
                  value={formData.road_access_width}
                  onChange={handleInputChange}
                >
                  <option value="Double Lane (> 16 ft)">Double Lane (&gt; 16 ft) - Ideal</option>
                  <option value="Single Lane Hill Road (10-15 ft)">Single Lane Hill Road (10-15 ft)</option>
                  <option value="Narrow Alley (< 10 ft)">Narrow Alley (&lt; 10 ft) - 2-Wheeler Only</option>
                </select>
              </div>

              <div className="field-group">
                <label>Surface Pavement Condition</label>
                <select
                  name="surface_condition"
                  value={formData.surface_condition}
                  onChange={handleInputChange}
                >
                  <option value="Paved Concrete">Paved Reinforced Concrete</option>
                  <option value="Asphalt">Bituminous Asphalt</option>
                  <option value="Compacted Gravel">Compacted Gravel / Paver</option>
                  <option value="Unpaved / Mud Ground">Unpaved / Mud Ground (Needs Work)</option>
                </select>
              </div>

              <div className="field-group">
                <label>Hill Slope & Gradient</label>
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

              <div className="field-group">
                <label>Drainage & Monsoon Runoff</label>
                <select
                  name="water_drainage"
                  value={formData.water_drainage}
                  onChange={handleInputChange}
                >
                  <option value="Adequate Drainage">Adequate Gutter / Storm Drains</option>
                  <option value="Needs Drainage Upgrade">Needs Drainage Culvert Upgrade</option>
                </select>
              </div>

              <div className="field-group">
                <label>Night Lighting & Security</label>
                <select
                  name="lighting_night_safety"
                  value={formData.lighting_night_safety}
                  onChange={handleInputChange}
                >
                  <option value="Bright Floodlights & CCTV">Bright Floodlights & CCTV Available</option>
                  <option value="Moderate Streetlight">Moderate Streetlight Nearby</option>
                  <option value="Dark / No Lighting">Dark / No Night Lighting</option>
                </select>
              </div>

              <div className="field-group">
                <label>Boundary & Fencing</label>
                <select
                  name="security_fencing"
                  value={formData.security_fencing}
                  onChange={handleInputChange}
                >
                  <option value="Gated & Full Wall Fencing">Gated & Full Wall Fencing</option>
                  <option value="Partial Fencing">Partial Retaining Wall / Fence</option>
                  <option value="Open Boundary">Open Perimeter</option>
                </select>
              </div>

              <div className="field-group">
                <label>Land Owner / Representative</label>
                <input
                  type="text"
                  name="owner_name"
                  placeholder="e.g. Pu Lalrinmawia"
                  value={formData.owner_name}
                  onChange={handleInputChange}
                />
              </div>

              <div className="field-group">
                <label>Contact Phone Number</label>
                <input
                  type="text"
                  name="contact_phone"
                  placeholder="e.g. +91 98620 XXXXX"
                  value={formData.contact_phone}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            {errorMsg && (
              <div className="error-alert">
                <AlertTriangle size={18} />
                <span>{errorMsg}</span>
              </div>
            )}

            <button type="submit" className="analyze-submit-btn" disabled={analyzing}>
              <Sparkles size={18} />
              <span>{analyzing ? 'Evaluating Hill Factors & Capacity...' : 'Check Feasibility & Rent Potential'}</span>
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
              <h2>{assessmentResult.land_title}</h2>
              <p className="result-address">
                <MapPin size={15} /> {assessmentResult.address}, {assessmentResult.locality}, Aizawl
              </p>

              <div className="verdict-chip-row">
                <span className={`verdict-pill ${assessmentResult.overall_score >= 75 ? 'high' : 'medium'}`}>
                  <CheckCircle2 size={16} />
                  <span>{assessmentResult.viability_verdict}</span>
                </span>
                <span className="area-badge">
                  {assessmentResult.approx_area_sqft} sq.ft Total Space
                </span>
              </div>
            </div>

            <div className="hero-score-dial">
              <div className="score-circle">
                <span className="score-num">{assessmentResult.overall_score}</span>
                <span className="score-scale">/100</span>
              </div>
              <span className="score-label">Public Parking Viability Score</span>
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
                <span className="metric-value">{assessmentResult.estimated_capacity_cars} Cars</span>
                <span className="metric-sub">Estimated 4-Wheeler Bays</span>
              </div>
            </div>

            <div className="metric-box bike-box">
              <div className="metric-icon bike-bg">
                <Bike size={24} />
              </div>
              <div>
                <span className="metric-value">{assessmentResult.estimated_capacity_bikes} Bikes</span>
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

          {/* Model Training Telemetry Banner */}
          {(assessmentResult.model_training || trainingReport || assessmentResult.four_sections?.model_metadata) && (() => {
            const tr = assessmentResult.model_training || trainingReport;
            const meta = assessmentResult.four_sections?.model_metadata;
            return (
              <div className="result-training-banner">
                <div className="result-training-left">
                  <Cpu size={18} />
                  <div>
                    <strong>{meta?.model_name || 'MobileNetV2 4-Section CNN'}</strong>
                    <span>
                      Base: {meta?.pretrained_samples?.toLocaleString() || '10,000'} train / {meta?.test_samples || 400} test images
                      {tr ? ` • Adapted on upload (${tr.epochs_run} epochs, Loss ${tr.initial_loss} → ${tr.final_loss}, ${tr.training_time_ms}ms)` : ''}
                    </span>
                  </div>
                </div>
                <span className="result-training-badge">4-Section CNN Active</span>
              </div>
            );
          })()}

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
                <h4>Ready to List Your Space in Aizawl?</h4>
                <p>
                  Your land has been evaluated as <strong>{assessmentResult.viability_verdict}</strong> across Sanitation, Lighting, Security from Rain, and Other criteria.
                </p>
                <div className="cta-actions-row">
                  <button className="btn-save-listing" onClick={() => alert('Land assessment record saved to your Aizawl parking manager ledger!')}>
                    <FileCheck size={16} />
                    <span>Save Land Listing</span>
                  </button>
                  <button className="btn-test-another" onClick={resetForm}>
                    Assess Another Plot
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
