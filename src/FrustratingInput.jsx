import React, { useState, useEffect, useRef } from 'react';
import './FrustratingInput.css';

const FrustratingInput = () => {
  const [floatingDigits, setFloatingDigits] = useState([]);
  const [capturedValues, setCapturedValues] = useState({
    day1: null, day2: null,
    month1: null, month2: null,
    year1: null, year2: null, year3: null, year4: null
  });
  const [currentTarget, setCurrentTarget] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [coherenceTimers, setCoherenceTimers] = useState({});
  const [showValidation, setShowValidation] = useState(false);
  const [validationAnswer, setValidationAnswer] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const containerRef = useRef(null);
  const animationFrameRef = useRef(null);
  const lastTimeRef = useRef(Date.now());

  const positions = ['day1', 'day2', 'month1', 'month2', 'year1', 'year2', 'year3', 'year4'];
  const labels = {
    day1: 'J', day2: 'J',
    month1: 'M', month2: 'M',
    year1: 'A', year2: 'A', year3: 'A', year4: 'A'
  };

  // Initialize floating digits
  useEffect(() => {
    const digits = [];
    for (let i = 0; i < 15; i++) {
      digits.push({
        id: i,
        value: Math.floor(Math.random() * 10),
        x: Math.random() * 80 + 10,
        y: Math.random() * 70 + 15,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 3
      });
    }
    setFloatingDigits(digits);

    // Set first random target
    const availablePositions = positions.filter(p => capturedValues[p] === null);
    if (availablePositions.length > 0) {
      setCurrentTarget(availablePositions[Math.floor(Math.random() * availablePositions.length)]);
    }
  }, []);

  // Smooth animation with requestAnimationFrame
  useEffect(() => {
    const animate = () => {
      const now = Date.now();
      const deltaTime = (now - lastTimeRef.current) / 16.67; // Normalize to 60fps
      lastTimeRef.current = now;

      setFloatingDigits(prev => prev.map(digit => {
        let { x, y, vx, vy, rotation, rotationSpeed } = digit;

        // Calculate distance from mouse
        const dx = mousePos.x - x;
        const dy = mousePos.y - y;
        const distanceFromMouse = Math.sqrt(dx * dx + dy * dy);
        
        // Calculate distance from capture zone center
        const captureX = 50;
        const captureY = 50;
        const dxCapture = captureX - x;
        const dyCapture = captureY - y;
        const distanceFromCapture = Math.sqrt(dxCapture * dxCapture + dyCapture * dyCapture);
        
        // Is digit in capture zone?
        const inCaptureZone = distanceFromCapture < 15;
        
        // Adjust repulsion based on location
        if (distanceFromMouse < 18 && distanceFromMouse > 0) {
          let force;
          if (inCaptureZone) {
            // Minimal repulsion in capture zone (easy to click)
            force = 0.03 / (distanceFromMouse * 0.25 + 0.1);
          } else {
            // Strong repulsion outside capture zone
            force = 2.0 / (distanceFromMouse * 0.08 + 0.1);
          }
          vx -= (dx / distanceFromMouse) * force * deltaTime;
          vy -= (dy / distanceFromMouse) * force * deltaTime;
        }

        // Random "sticky" moments (digit slows down randomly)
        if (Math.random() < 0.002 * deltaTime) {
          vx *= 0.3;
          vy *= 0.3;
        }

        // Add wandering behavior for more natural movement
        vx += (Math.random() - 0.5) * 0.12 * deltaTime;
        vy += (Math.random() - 0.5) * 0.12 * deltaTime;

        // Slight attraction to capture zone (makes it possible but annoying)
        if (!inCaptureZone && distanceFromCapture < 35) {
          const attractForce = 0.05;
          vx += (dxCapture / distanceFromCapture) * attractForce * deltaTime;
          vy += (dyCapture / distanceFromCapture) * attractForce * deltaTime;
        }

        // Update position with deltaTime
        x += vx * deltaTime;
        y += vy * deltaTime;

        // Bounce off walls with energy loss
        if (x <= 5 || x >= 95) {
          vx = -vx * 0.7;
          x = x <= 5 ? 5 : 95;
        }
        if (y <= 10 || y >= 85) {
          vy = -vy * 0.7;
          y = y <= 10 ? 10 : 85;
        }

        // Velocity damping for realistic physics
        const dampingFactor = inCaptureZone ? 0.92 : 0.98;
        vx *= dampingFactor;
        vy *= dampingFactor;

        // Max velocity cap
        const maxVel = 2.5;
        const vel = Math.sqrt(vx * vx + vy * vy);
        if (vel > maxVel) {
          vx = (vx / vel) * maxVel;
          vy = (vy / vel) * maxVel;
        }

        // Smooth rotation
        rotation += rotationSpeed * deltaTime;

        return { ...digit, x, y, vx, vy, rotation };
      }));

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [mousePos]);

  // Coherence decay
  useEffect(() => {
    const intervals = {};
    Object.keys(capturedValues).forEach(key => {
      if (capturedValues[key] !== null && !coherenceTimers[key]) {
        const timer = setTimeout(() => {
          setCapturedValues(prev => ({ ...prev, [key]: null }));
          setCoherenceTimers(prev => {
            const newTimers = { ...prev };
            delete newTimers[key];
            return newTimers;
          });
          
          // Set new random target
          const availablePositions = positions.filter(p => capturedValues[p] === null);
          if (availablePositions.length > 0) {
            setCurrentTarget(availablePositions[Math.floor(Math.random() * availablePositions.length)]);
          }
        }, 8000 + Math.random() * 4000);
        
        intervals[key] = timer;
        setCoherenceTimers(prev => ({ ...prev, [key]: timer }));
      }
    });

    return () => {
      Object.values(intervals).forEach(clearTimeout);
    };
  }, [capturedValues]);

  const handleMouseMove = (e) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setMousePos({
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100
      });
    }
  };

  const handleDigitClick = (digit) => {
    if (!currentTarget) return;

    // Check if digit is in capture zone
    const captureX = 50;
    const captureY = 50;
    const distance = Math.sqrt(
      Math.pow(digit.x - captureX, 2) + Math.pow(digit.y - captureY, 2)
    );

    if (distance < 15) {
      setCapturedValues(prev => ({ ...prev, [currentTarget]: digit.value }));
      setAttempts(prev => prev + 1);

      // Pick next random target
      const availablePositions = positions.filter(p => 
        p !== currentTarget && capturedValues[p] === null
      );
      
      if (availablePositions.length > 0) {
        setCurrentTarget(availablePositions[Math.floor(Math.random() * availablePositions.length)]);
      } else {
        setCurrentTarget(null);
        setShowValidation(true);
      }
    }
  };

  const validateAnswer = () => {  
    const day = parseInt(`${capturedValues.day1}${capturedValues.day2}`) || 0;
    const month = parseInt(`${capturedValues.month1}${capturedValues.month2}`) || 0;
    const year = parseInt(`${capturedValues.year1}${capturedValues.year2}${capturedValues.year3}${capturedValues.year4}`) || 0;
    
    // Validate day (1-31)
    if (day < 1 || day > 31) {
      alert('Jour invalide ! Le jour doit être entre 1 et 31. Les chiffres vont se réinitialiser...');
      resetForm();
      return;
    }
    
    // Validate month (1-12)
    if (month < 1 || month > 12) {
      alert('Mois invalide ! Le mois doit être entre 1 et 12. Les chiffres vont se réinitialiser...');
      resetForm();
      return;
    }
    
    // Validate year (1900-2025)
    if (year < 1900 || year > 2025) {
      alert('Année invalide ! L\'année doit être entre 1900 et 2025. Les chiffres vont se réinitialiser...');
      resetForm();
      return;
    }
    
    // Validate day based on month
    const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (day > daysInMonth[month - 1]) {
      alert(`Jour invalide pour le mois ${month} ! Les chiffres vont se réinitialiser...`);
      resetForm();
      return;
    }
    
    // All validations passed
    setIsComplete(true);
  };

  const resetForm = () => {
    setCapturedValues({
      day1: null, day2: null,
      month1: null, month2: null,
      year1: null, year2: null, year3: null, year4: null
    });
    setCoherenceTimers({});
    setShowValidation(false);
    setValidationAnswer('');
    const availablePositions = positions.filter(p => capturedValues[p] === null);
    setCurrentTarget(availablePositions[Math.floor(Math.random() * availablePositions.length)]);
  };

  // Success Screen
  if (isComplete) {
    return (
      <div className="success-screen">
        <div className="success-card">
          <svg className="success-icon check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <h1>Félicitations ! 🎉</h1>
          <p className="success-message">
            Vous avez réussi à entrer votre date d'anniversaire !
          </p>
          <div className="success-date-box">
            <p className="success-date-value">
              {capturedValues.day1}{capturedValues.day2}/{capturedValues.month1}{capturedValues.month2}/{capturedValues.year1}{capturedValues.year2}{capturedValues.year3}{capturedValues.year4}
            </p>
          </div>
          <p className="success-stats">
            Tentatives de capture : {attempts}
          </p>
          <p className="success-quote">
            "Si une machine doit être notre servante, elle doit être conçue pour être facile à utiliser."
            <br />- Donald Norman (on a fait exactement l'inverse)
          </p>
        </div>
      </div>
    );
  }

  // Validation Screen
  if (showValidation) {
    const day = parseInt(`${capturedValues.day1}${capturedValues.day2}`) || 0;
    const month = parseInt(`${capturedValues.month1}${capturedValues.month2}`) || 0;
    const year = parseInt(`${capturedValues.year1}${capturedValues.year2}${capturedValues.year3}${capturedValues.year4}`) || 0;

    return (
      <div className="validation-screen">
        <div className="validation-card">
          <svg className="validation-icon alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <h2>Validation Finale</h2>
          <div className="captured-date-box">
            <p className="captured-date-text">
              Date capturée :
            </p>
            <p className="captured-date-value">
              {capturedValues.day1}{capturedValues.day2}/{capturedValues.month1}{capturedValues.month2}/{capturedValues.year1}{capturedValues.year2}{capturedValues.year3}{capturedValues.year4}
            </p>
          </div>
          <div className="validation-question-box">
            <p className="validation-prompt">
              Vérifiez votre date d'anniversaire :
            </p>
            <p className="validation-formula">
              Jour : {day} | Mois : {month} | Année : {year}
            </p>
            <p className="validation-hint">
              Cette date est-elle correcte ?
            </p>
          </div>
          <button
            onClick={validateAnswer}
            className="validation-button"
          >
            Confirmer la date
          </button>
          <p className="validation-warning">
            ⚠️ La date sera validée automatiquement (Jour: 1-31, Mois: 1-12, Année: 1900-2025)
          </p>
        </div>
      </div>
    );
  }

  // Main Game Screen
  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="quantum-container"
    >
      {/* Header */}
      <div className="quantum-header">
        <div className="header-content">
          <div className="header-top">
            <div className="title-section">
              <svg className="icon calendar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <h1>The Quantum Birthday Input</h1>
            </div>
            <div className="attempts-badge">
              <svg className="icon zap-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              <span>{attempts} tentatives</span>
            </div>
          </div>
          <p className="header-subtitle">
            🎯 Entrer votre date d'anniversaire en attrapant les chiffres flottants
          </p>
        </div>
      </div>

      {/* Instructions Panel */}
      <div className="instructions-panel">
        <h3>
          <svg className="icon sparkles-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" />
          </svg>
          Instructions
        </h3>
        <ul>
          <li>• Les chiffres fuient votre curseur</li>
          <li>• Cliquez sur un chiffre dans la zone centrale</li>
          <li>• Ordre de remplissage : <span className="text-yellow">ALÉATOIRE</span></li>
          <li>• Les chiffres capturés peuvent <span className="text-red">disparaître</span></li>
          <li>• Position actuelle : <span className="text-green">{labels[currentTarget]}</span></li>
        </ul>
      </div>

      {/* Date Display */}
      <div className="date-display">
        <div className="date-slots">
          <div className="date-group">
            {['day1', 'day2'].map(key => (
              <div key={key} className={`date-slot ${
                currentTarget === key ? 'active' : 
                capturedValues[key] !== null ? 'captured' : 'empty'
              }`}>
                {capturedValues[key] ?? '_'}
              </div>
            ))}
          </div>
          <span className="date-separator">/</span>
          <div className="date-group">
            {['month1', 'month2'].map(key => (
              <div key={key} className={`date-slot ${
                currentTarget === key ? 'active' : 
                capturedValues[key] !== null ? 'captured' : 'empty'
              }`}>
                {capturedValues[key] ?? '_'}
              </div>
            ))}
          </div>
          <span className="date-separator">/</span>
          <div className="date-group">
            {['year1', 'year2', 'year3', 'year4'].map(key => (
              <div key={key} className={`date-slot ${
                currentTarget === key ? 'active' : 
                capturedValues[key] !== null ? 'captured' : 'empty'
              }`}>
                {capturedValues[key] ?? '_'}
              </div>
            ))}
          </div>
        </div>
        <p className="date-label">JJ/MM/AAAA</p>
      </div>

      {/* Capture Zone */}
      <div className="capture-zone">
        <div className="capture-zone-inner">
          <p className="capture-zone-text">ZONE DE</p>
          <p className="capture-zone-text">CAPTURE</p>
        </div>
      </div>

      {/* Floating Digits */}
      {floatingDigits.map(digit => (
        <div
          key={digit.id}
          onClick={() => handleDigitClick(digit)}
          style={{
            left: `${digit.x}%`,
            top: `${digit.y}%`,
            transform: `translate(-50%, -50%) rotate(${digit.rotation}deg)`,
            willChange: 'transform'
          }}
          className="floating-digit"
        >
          <div className="digit-container">
            <div className="digit-glow"></div>
            <div className="digit-circle">
              {digit.value}
            </div>
          </div>
        </div>
      ))}

      {/* Footer */}
      <div className="quantum-footer">
        <p className="footer-quote">
          "Si une machine doit être notre servante, elle doit être conçue pour être facile à utiliser." - Donald Norman
        </p>
        <p className="footer-subtext">
          (Nous avons fait exactement l'inverse)
        </p>
      </div>
    </div>
  );
};

export default FrustratingInput;