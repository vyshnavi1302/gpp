import React, { useState, useEffect } from 'react';

const KARAT_MULTIPLIERS = {
  '24K': 1.0,
  '22K': 22/24,
  '20K': 20/24,
  '18K': 18/24,
  '14K': 14/24
};

const UNITS = {
  'Grams': 1.0,
  'Tola': 11.6638,
  'Sovereign (Pavan)': 7.98805
};

function CalculatorPage() {
  const [basePrice, setBasePrice] = useState(null);
  const [weight, setWeight] = useState(1);
  const [selectedUnit, setSelectedUnit] = useState('Grams');
  const [selectedKarat, setSelectedKarat] = useState('22K');
  const [makingChargePercent, setMakingChargePercent] = useState(10);
  const gstPercent = 3.0; // Fixed GST rate for gold in India

  useEffect(() => {
    const baseUrl = import.meta.env.VITE_API_URL || 
      (window.location.hostname === 'localhost' && window.location.port === '5173' ? 'http://localhost:8000' : '');
      
    fetch(`${baseUrl}/api/predict?period=1mo`)
      .then(res => res.json())
      .then(json => {
        if(json.data) {
          const historical = json.data.filter(d => !d.isPrediction);
          if (historical.length > 0) {
            setBasePrice(historical[historical.length - 1].price);
          }
        }
      })
      .catch(console.error);
  }, []);

  // 1. Calculate the pure gold market price for the requested Karat per 10g
  const marketPricePer10g = basePrice ? basePrice * KARAT_MULTIPLIERS[selectedKarat] : 0;
  
  // 2. Calculate the exact weight in grams based on selected unit
  const weightInGrams = weight * UNITS[selectedUnit];
  
  // 3. Raw Gold Value for the specified weight
  const rawGoldValue = (marketPricePer10g / 10) * weightInGrams;
  
  // 4. Making Charges (Calculated as a percentage of the raw gold value)
  const makingCharges = rawGoldValue * (makingChargePercent / 100);
  
  // 5. GST (3% applied to the SUM of raw gold + making charges)
  const gstAmount = (rawGoldValue + makingCharges) * (gstPercent / 100);
  
  // 6. Final Retail Price
  const finalPrice = rawGoldValue + makingCharges + gstAmount;

  return (
    <>
      <div className="page-header">
        <div className="page-title">
          <h2>Retail Price Calculator</h2>
          <p className="subtitle">Calculate true showroom value including Making Charges & 3% GST</p>
        </div>
      </div>

      <div className="calc-container" style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 300px' }}>
          <div className="input-group">
            <label>Select Purity (Karat)</label>
            <div className="karat-selector" style={{ display: 'inline-flex', flexWrap: 'wrap' }}>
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

          <div className="input-group" style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <div style={{ flex: 1 }}>
              <label>Weight</label>
              <input 
                type="number" 
                min="0"
                step="0.01"
                value={weight} 
                onChange={(e) => setWeight(parseFloat(e.target.value) || 0)} 
                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-main)' }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label>Unit</label>
              <select 
                value={selectedUnit} 
                onChange={(e) => setSelectedUnit(e.target.value)}
                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-color)', color: 'var(--text-main)' }}
              >
                {Object.keys(UNITS).map(unit => (
                  <option key={unit} value={unit}>{unit}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="input-group" style={{ marginTop: '1.5rem' }}>
            <label>Jeweler Making Charges (%)</label>
            <input 
              type="number" 
              min="0"
              max="100"
              value={makingChargePercent} 
              onChange={(e) => setMakingChargePercent(parseFloat(e.target.value) || 0)} 
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-main)' }}
            />
          </div>
        </div>

        <div className="result-box" style={{ flex: '1 1 350px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>Retail Invoice Breakdown</h3>
          
          {basePrice === null ? (
            <div style={{ color: 'var(--text-muted)' }}>Loading live market data...</div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Market Gold Value ({weightInGrams.toFixed(2)}g at {selectedKarat})</span>
                <span>₹{rawGoldValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Making Charges ({makingChargePercent}%)</span>
                <span>+ ₹{makingCharges.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>GST (3%)</span>
                <span>+ ₹{gstAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Total Final Price</span>
                <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--accent)' }}>
                  ₹{finalPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default CalculatorPage;
