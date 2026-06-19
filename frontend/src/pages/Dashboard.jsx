import React, { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { TrendingUp, Activity, DollarSign } from 'lucide-react';

const KARAT_MULTIPLIERS = {
  '24K': 1.0,
  '22K': 22/24,
  '20K': 20/24,
  '18K': 18/24,
  '14K': 14/24
};

const PERIODS = [
  { label: '1M', value: '1mo' },
  { label: '3M', value: '3mo' },
  { label: '6M', value: '6mo' },
  { label: '1Y', value: '1y' },
  { label: '5Y', value: '5y' }
];

function Dashboard() {
  const [rawData, setRawData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedKarat, setSelectedKarat] = useState('24K');
  const [selectedPeriod, setSelectedPeriod] = useState('6mo');

  useEffect(() => {
    setLoading(true);
    // Use VITE_API_URL for production, fallback to localhost for dev, or relative for docker Nginx proxy
    const baseUrl = import.meta.env.VITE_API_URL || 
      (window.location.hostname === 'localhost' && window.location.port === '5173' ? 'http://localhost:8000' : '');
      
    fetch(`${baseUrl}/api/predict?period=${selectedPeriod}`)
      .then(res => res.json())
      .then(json => {
        setRawData(json.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [selectedPeriod]);

  // Compute derived data based on selected Karat
  const { data, currentPrice, predictedEndPrice } = useMemo(() => {
    if (!rawData) return { data: [], currentPrice: 0, predictedEndPrice: 0 };
    const multiplier = KARAT_MULTIPLIERS[selectedKarat];
    
    const transformedData = rawData.map(d => ({
      ...d,
      price: d.price * multiplier
    }));
    
    const historical = transformedData.filter(d => !d.isPrediction);
    const predictions = transformedData.filter(d => d.isPrediction);
    
    let current = 0;
    let endPrice = 0;
    
    if (historical.length > 0) {
      current = historical[historical.length - 1].price;
    }
    if (predictions.length > 0) {
      endPrice = predictions[predictions.length - 1].price;
    }
    
    return { data: transformedData, currentPrice: current, predictedEndPrice: endPrice };
  }, [rawData, selectedKarat]);

  const priceChange = predictedEndPrice - currentPrice;
  const percentChange = currentPrice ? ((priceChange / currentPrice) * 100).toFixed(2) : 0;
  const isPositive = priceChange >= 0;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload;
      return (
        <div className="custom-tooltip">
          <p className="tooltip-date">{label}</p>
          <p className="tooltip-price">₹{payload[0].value.toFixed(2)}</p>
          {point.isPrediction && <span className="tooltip-badge">Prediction</span>}
        </div>
      );
    }
    return null;
  };

  if (loading && data.length === 0) {
    return (
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Analyzing market trends & fetching predictions...</p>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title">
          <h2>Market Overview</h2>
          <p className="subtitle">AI-Powered Indian Market Forecast (₹/10g)</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className="karat-selector">
            {PERIODS.map(p => (
              <button 
                key={p.value}
                className={`karat-btn ${selectedPeriod === p.value ? 'active' : ''}`}
                onClick={() => setSelectedPeriod(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="karat-selector">
            {Object.keys(KARAT_MULTIPLIERS).map(karat => (
              <button 
                key={karat}
                className={`karat-btn ${selectedKarat === karat ? 'active' : ''}`}
                onClick={() => setSelectedKarat(karat)}
              >
                {karat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="dashboard">
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-icon-wrapper">
              <DollarSign size={20} />
            </div>
            <div className="metric-info">
              <p className="metric-label">Current Price ({selectedKarat} / 10g)</p>
              <h2 className="metric-value">₹{currentPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</h2>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon-wrapper">
              <Activity size={20} />
            </div>
            <div className="metric-info">
              <p className="metric-label">30-Day Forecast</p>
              <h2 className="metric-value">₹{predictedEndPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</h2>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon-wrapper" style={{ color: isPositive ? '#4ade80' : '#f87171' }}>
              <TrendingUp size={20} />
            </div>
            <div className="metric-info">
              <p className="metric-label">Expected Change</p>
              <h2 className="metric-value" style={{ color: isPositive ? '#4ade80' : '#f87171' }}>
                {isPositive ? '+' : ''}{percentChange}%
              </h2>
            </div>
          </div>
        </div>

        <div className="chart-container" style={{ position: 'relative' }}>
          {loading && (
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(11, 15, 25, 0.7)', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '16px' }}>
              <div className="spinner"></div>
            </div>
          )}
          <div className="chart-header">
            <h3>Price Prediction Model ({selectedKarat})</h3>
            <div className="legend">
              <span className="legend-item"><span className="dot historical"></span>Historical</span>
              <span className="legend-item"><span className="dot prediction"></span>Predicted</span>
            </div>
          </div>
          
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="var(--text-muted)" 
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  tickMargin={10}
                  minTickGap={30}
                />
                <YAxis 
                  domain={['dataMin - 1000', 'dataMax + 1000']} 
                  stroke="var(--text-muted)" 
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  tickFormatter={(value) => `₹${(value/1000).toFixed(0)}k`}
                  width={80}
                />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine x={data.find(d => d.isPrediction)?.date} stroke="var(--text-muted)" strokeDasharray="3 3" />
                
                {/* Historical Line */}
                <Line 
                  type="monotone" 
                  dataKey="price" 
                  stroke="var(--text-main)" 
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 6, fill: 'var(--text-main)', stroke: 'var(--bg-color)', strokeWidth: 2 }}
                  isAnimationActive={true}
                />
                
                {/* Predicted Line overlay */}
                <Line 
                  type="monotone" 
                  dataKey={(d) => d.isPrediction ? d.price : null}
                  stroke="var(--accent)" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  activeDot={{ r: 6, fill: 'var(--accent)', stroke: 'var(--bg-color)', strokeWidth: 2 }}
                  isAnimationActive={true}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  );
}

export default Dashboard;
