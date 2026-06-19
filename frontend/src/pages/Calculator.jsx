import React, { useState, useEffect } from 'react';

const KARAT_MULTIPLIERS = {
  '24K': 1.0,
  '22K': 22/24,
  '20K': 20/24,
  '18K': 18/24,
  '14K': 14/24
};

function CalculatorPage() {
  const [basePrice, setBasePrice] = useState(null);
  const [weight, setWeight] = useState(10);
  const [selectedKarat, setSelectedKarat] = useState('24K');

  useEffect(() => {
    fetch('http://localhost:8000/api/predict')
      .then(res => res.json())
      .then(json => {
        const historical = json.data.filter(d => !d.isPrediction);
        if (historical.length > 0) {
          setBasePrice(historical[historical.length - 1].price);
        }
      })
      .catch(console.error);
  }, []);

  const currentPricePer10g = basePrice ? basePrice * KARAT_MULTIPLIERS[selectedKarat] : 0;
  const currentPricePerGram = currentPricePer10g / 10;
  const finalPrice = currentPricePerGram * weight;

  return (
    <>
      <div className="page-header">
        <div className="page-title">
          <h2>Price Calculator</h2>
          <p className="subtitle">Calculate current market value based on weight and purity</p>
        </div>
      </div>

      <div className="calc-container">
        <div className="input-group">
          <label>Select Purity (Karat)</label>
          <div className="karat-selector" style={{ display: 'inline-flex', width: 'fit-content' }}>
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

        <div className="input-group">
          <label>Weight in Grams</label>
          <input 
            type="number" 
            min="0"
            value={weight} 
            onChange={(e) => setWeight(parseFloat(e.target.value) || 0)} 
          />
        </div>

        <div className="result-box">
          <h3>Estimated Value in INR (₹)</h3>
          <div className="final-price">
            {basePrice === null ? (
              <span style={{ fontSize: '1.5rem', color: 'var(--text-muted)' }}>Loading live price...</span>
            ) : (
              `₹${finalPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
            )}
          </div>
          <p className="subtitle" style={{ marginTop: '0.5rem' }}>
            Based on current {selectedKarat} rate: ₹{currentPricePer10g.toLocaleString(undefined, { maximumFractionDigits: 2 })} / 10g
          </p>
        </div>
      </div>
    </>
  );
}

export default CalculatorPage;
