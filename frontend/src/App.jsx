import React from 'react';
import { Routes, Route, NavLink } from 'react-router-dom';
import { TrendingUp, LayoutDashboard, Calculator, CheckCircle } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import CalculatorPage from './pages/Calculator';
import Validation from './pages/Validation';
import './App.css';

function App() {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="logo-container">
          <div className="logo-icon">
            <TrendingUp size={24} color="var(--accent)" />
          </div>
          <h1>Gold<span className="accent-text">Predict</span></h1>
        </div>
        
        <nav className="nav-links">
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={20} />
            Dashboard
          </NavLink>
          <NavLink to="/calculator" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Calculator size={20} />
            Price Calculator
          </NavLink>
          <NavLink to="/validation" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <CheckCircle size={20} />
            Model Validation
          </NavLink>
        </nav>
      </aside>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/calculator" element={<CalculatorPage />} />
          <Route path="/validation" element={<Validation />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
