import React, { useState, useMemo } from 'react';
import './App.css';
import { Activity, Thermometer, Droplets, Info, AlertTriangle } from 'lucide-react';

// Types
interface ElectrolyteState {
  potassium: number; // mmol/L
  calcium: number;   // mg/dL
}

const NORMAL_K = { min: 3.5, max: 5.0 };
const NORMAL_CA = { min: 8.5, max: 10.5 };

const App: React.FC = () => {
  const [levels, setLevels] = useState<ElectrolyteState>({
    potassium: 4.2,
    calcium: 9.5,
  });

  const getStatus = (val: number, range: { min: number; max: number }) => {
    if (val < range.min - 0.5 || val > range.max + 1.0) return 'danger';
    if (val < range.min || val > range.max) return 'warning';
    return 'normal';
  };

  const kStatus = getStatus(levels.potassium, NORMAL_K);
  const caStatus = getStatus(levels.calcium, NORMAL_CA);

  // ECG Waveform Generator Logic
  const generateECGPath = useMemo(() => {
    const { potassium: k, calcium: ca } = levels;
    
    // Waveform Parameters based on electrolytes
    const pWaveAmp = Math.max(0, 10 * (1 - Math.max(0, (k - 5.5) / 3))); // Flattens in hyperkalemia
    const qrsWidth = 20 + Math.max(0, (k - 5.5) * 15); // Widens in hyperkalemia
    const tWaveAmp = 20 + (k - 4.2) * 25; // Peaked in hyperkalemia, flat/inverted in hypokalemia
    const stLength = 40 + (9.5 - ca) * 15; // Prolongs in hypocalcemia, shortens in hypercalcemia
    const uWaveAmp = k < 3.5 ? (3.5 - k) * 10 : 0; // Appears in hypokalemia

    const baseline = 100;
    let x = 0;
    let path = `M 0 ${baseline}`;

    // Helper to add a wave
    const addWave = (width: number, amp: number, type: 'sin' | 'tri' | 'qrs') => {
      const startX = x;
      if (type === 'sin') {
        const cp1x = startX + width * 0.25;
        const cp1y = baseline - amp;
        const cp2x = startX + width * 0.75;
        const cp2y = baseline - amp;
        const endX = startX + width;
        path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${endX} ${baseline}`;
      } else if (type === 'qrs') {
        const qX = startX + width * 0.2;
        const rX = startX + width * 0.5;
        const sX = startX + width * 0.8;
        const endX = startX + width;
        path += ` L ${qX} ${baseline + 5} L ${rX} ${baseline - 60} L ${sX} ${baseline + 15} L ${endX} ${baseline}`;
      }
      x += width;
    };

    // Draw 3 cycles
    for (let i = 0; i < 3; i++) {
      // Isoelectric line
      path += ` L ${x + 20} ${baseline}`; x += 20;
      
      // P Wave
      addWave(30, pWaveAmp, 'sin');
      
      // PR Segment
      path += ` L ${x + 15} ${baseline}`; x += 15;
      
      // QRS Complex
      addWave(qrsWidth, 60, 'qrs');
      
      // ST Segment (Affected by Calcium)
      path += ` L ${x + stLength} ${baseline}`; x += stLength;
      
      // T Wave (Affected by Potassium)
      addWave(40, tWaveAmp, 'sin');

      // U Wave (Hypokalemia)
      if (uWaveAmp > 0) {
        path += ` L ${x + 10} ${baseline}`; x += 10;
        addWave(25, uWaveAmp, 'sin');
      }
      
      // TP Segment
      path += ` L ${x + 50} ${baseline}`; x += 50;
    }

    return path;
  }, [levels]);

  const getKNote = () => {
    if (levels.potassium > 7.0) return "Severe Hyperkalemia: Peaked T waves, wide QRS, risk of sine wave and arrest.";
    if (levels.potassium > 5.5) return "Hyperkalemia: Tall, peaked T waves and widening of the QRS complex.";
    if (levels.potassium < 3.0) return "Severe Hypokalemia: Flattened T waves, prominent U waves, ST depression.";
    if (levels.potassium < 3.5) return "Hypokalemia: T wave flattening and emergence of U waves.";
    return "Normal Potassium: Stable P, QRS, and T wave morphology.";
  };

  const getCaNote = () => {
    if (levels.calcium > 12.0) return "Hypercalcemia: Shortened ST segment and shortened QT interval.";
    if (levels.calcium < 7.0) return "Severe Hypocalcemia: Marked prolongation of the ST segment and QT interval.";
    if (levels.calcium < 8.5) return "Hypocalcemia: Prolongation of the ST segment leading to a long QT interval.";
    return "Normal Calcium: Normal ST segment duration and QT interval.";
  };

  return (
    <div className="app-container">
      <header>
        <h1>ECG Electrolyte Simulator</h1>
        <p>Visualize how electrolyte imbalances morph the cardiac rhythm</p>
      </header>

      <main className="main-content">
        <section className="viewer-card">
          <div className="ecg-grid"></div>
          <div className="ecg-grid-fine"></div>
          <svg viewBox={`0 0 800 200`} className="ecg-svg" width="100%" height="300" preserveAspectRatio="none">
            <path 
              d={generateECGPath} 
              className="ecg-path"
              fill="none" 
              stroke="var(--accent-color)" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
          </svg>
        </section>

        <section className="controls-container">
          {/* Potassium Control */}
          <div className="control-card">
            <div className="control-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Droplets size={20} color="#00ff88" />
                <h3>Potassium (K<sup>+</sup>)</h3>
              </div>
              <span className={`status-badge status-${kStatus}`}>
                {kStatus === 'normal' ? 'Optimal' : kStatus === 'warning' ? 'Warning' : 'Critical'}
              </span>
            </div>
            <div className="value-display">{levels.potassium.toFixed(1)} <small>mmol/L</small></div>
            <div className="slider-wrapper">
              <div 
                className="normal-highlight" 
                style={{ 
                  left: `${((NORMAL_K.min - 1) / (9 - 1)) * 100}%`, 
                  width: `${((NORMAL_K.max - NORMAL_K.min) / (9 - 1)) * 100}%` 
                }}
              ></div>
              <input 
                type="range" 
                min="1.0" 
                max="9.0" 
                step="0.1" 
                value={levels.potassium} 
                onChange={(e) => setLevels({ ...levels, potassium: parseFloat(e.target.value) })}
              />
            </div>
            <div className="range-labels">
              <span>1.0</span>
              <span>Normal Range: 3.5 - 5.0</span>
              <span>9.0</span>
            </div>
            <div className="clinical-notes">
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', color: 'var(--accent-color)' }}>
                <Activity size={16} />
                <strong>ECG Findings</strong>
              </div>
              {getKNote()}
            </div>
          </div>

          {/* Calcium Control */}
          <div className="control-card">
            <div className="control-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Thermometer size={20} color="#00d2ff" />
                <h3>Calcium (Ca<sup>2+</sup>)</h3>
              </div>
              <span className={`status-badge status-${caStatus}`}>
                {caStatus === 'normal' ? 'Optimal' : caStatus === 'warning' ? 'Warning' : 'Critical'}
              </span>
            </div>
            <div className="value-display">{levels.calcium.toFixed(1)} <small>mg/dL</small></div>
            <div className="slider-wrapper">
              <div 
                className="normal-highlight" 
                style={{ 
                  left: `${((NORMAL_CA.min - 5) / (15 - 5)) * 100}%`, 
                  width: `${((NORMAL_CA.max - NORMAL_CA.min) / (15 - 5)) * 100}%` 
                }}
              ></div>
              <input 
                type="range" 
                min="5.0" 
                max="15.0" 
                step="0.1" 
                value={levels.calcium} 
                onChange={(e) => setLevels({ ...levels, calcium: parseFloat(e.target.value) })}
              />
            </div>
            <div className="range-labels">
              <span>5.0</span>
              <span>Normal Range: 8.5 - 10.5</span>
              <span>15.0</span>
            </div>
            <div className="clinical-notes">
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', color: '#00d2ff' }}>
                <Info size={16} />
                <strong>ECG Findings</strong>
              </div>
              {getCaNote()}
            </div>
          </div>
        </section>

        {kStatus === 'danger' || caStatus === 'danger' ? (
          <div className="control-card" style={{ border: '1px solid var(--danger-color)', display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <AlertTriangle color="var(--danger-color)" size={32} />
            <div>
              <h4 style={{ margin: 0, color: 'var(--danger-color)' }}>Clinical Alert: Critical Levels Detected</h4>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Immediate intervention may be required to prevent life-threatening arrhythmias.
              </p>
            </div>
          </div>
        ) : null}
      </main>

      <footer style={{ marginTop: '3rem', color: 'var(--text-secondary)', fontSize: '0.8rem', textAlign: 'center', maxWidth: '600px', opacity: 0.6 }}>
        <p>
          <strong>Educational Simulation:</strong> This tool is for educational purposes only and does not provide medical advice or diagnosis. 
          Electrolyte effects on ECG vary based on patient factors, medications, and clinical context.
        </p>
        <p>© 2026 Cardiac Sim Lab • Designed for Medical Education</p>
      </footer>
    </div>
  );
};

export default App;
