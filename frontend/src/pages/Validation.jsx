import React, { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, Activity, Crosshair } from 'lucide-react';

const KARAT_MULTIPLIERS = {
  '24K': 1.0,
  '22K': 22/24,
  '20K': 20/24,
  '18K': 18/24,
  '14K': 14/24
};

function Validation() {
  const [backtestData, setBacktestData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedKarat, setSelectedKarat] = useState('24K');

  useEffect(() => {
    const baseUrl = import.meta.env.VITE_API_URL || 
      (window.location.hostname === 'localhost' && window.location.port === '5173' ? 'http://localhost:8000' : '');
      
    fetch(`${baseUrl}/api/backtest`)
      .then(res => res.json())
      .then(json => {
        setBacktestData(json);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const { data, metrics } = useMemo(() => {
    if (!backtestData || !backtestData.data) return { data: [], metrics: null };
    
    const multiplier = KARAT_MULTIPLIERS[selectedKarat];
    
    const transformedData = backtestData.data.map(d => ({
      date: d.date,
      actual: d.actual * multiplier,
      predicted: d.predicted * multiplier
    }));
    
    // Scale the absolute metrics (MAE, RMSE) based on Karat, but percentage (MAPE, Accuracy) stays the same
    const transformedMetrics = {
      ...backtestData.metrics,
      mae: backtestData.metrics.mae * multiplier,
      rmse: backtestData.metrics.rmse * multiplier
    };
    
    return { data: transformedData, metrics: transformedMetrics };
  }, [backtestData, selectedKarat]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-tooltip">
          <p className="tooltip-date">{label}</p>
          {payload.map((p, i) => (
            <p key={i} className="tooltip-price" style={{ color: p.color, fontSize: '1rem', marginBottom: '0.25rem' }}>
              {p.name}: ₹{p.value.toFixed(2)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Running backtest simulations on historical data...</p>
      </div>
    );
  }

  if (backtestData?.error) {
    return (
      <div className="loading-state">
        <p style={{ color: 'var(--text-main)' }}>Error: {backtestData.error}</p>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title">
          <h2>Model Validation</h2>
          <p className="subtitle">Backtesting the AI algorithm against actual historical data</p>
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

      {metrics && (
        <div className="dashboard">
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-icon-wrapper" style={{ color: '#4ade80' }}>
                <Crosshair size={20} />
              </div>
              <div className="metric-info">
                <p className="metric-label">Model Accuracy</p>
                <h2 className="metric-value">{metrics.accuracy.toFixed(2)}%</h2>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon-wrapper" style={{ color: '#facc15' }}>
                <Activity size={20} />
              </div>
              <div className="metric-info">
                <p className="metric-label">Avg Error (MAE / 10g)</p>
                <h2 className="metric-value">± ₹{metrics.mae.toLocaleString(undefined, { maximumFractionDigits: 2 })}</h2>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon-wrapper" style={{ color: '#f87171' }}>
                <TrendingUp size={20} />
              </div>
              <div className="metric-info">
                <p className="metric-label">Error Rate (MAPE)</p>
                <h2 className="metric-value">{metrics.mape.toFixed(2)}%</h2>
              </div>
            </div>
          </div>

          <div className="chart-container">
            <div className="chart-header">
              <h3>Actual vs Predicted Prices ({selectedKarat})</h3>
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
                    minTickGap={5}
                  />
                  <YAxis 
                    domain={['dataMin - 1000', 'dataMax + 1000']} 
                    stroke="var(--text-muted)" 
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    tickFormatter={(value) => `₹${(value/1000).toFixed(0)}k`}
                    width={80}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="top" height={36}/>
                  
                  {/* Actual Line */}
                  <Line 
                    type="monotone" 
                    dataKey="actual" 
                    name="Actual Price"
                    stroke="var(--text-main)" 
                    strokeWidth={2}
                    dot={{ r: 3, fill: 'var(--text-main)' }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={true}
                  />
                  
                  {/* Predicted Line */}
                  <Line 
                    type="monotone" 
                    dataKey="predicted" 
                    name="Predicted Price"
                    stroke="var(--accent)" 
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3, fill: 'var(--accent)' }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={true}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Validation;
