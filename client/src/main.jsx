import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { MATHJAX_URL, mathjaxConfig } from '../../shared/mathjax-config.js';
import './styles.css';

// MathJax from its CDN, with the configuration of the generated site.
window.MathJax = mathjaxConfig;
const script = document.createElement('script');
script.src = MATHJAX_URL;
script.async = true;
document.head.appendChild(script);

createRoot(document.getElementById('root')).render(<App />);
