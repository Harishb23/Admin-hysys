import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import ScrollToTop from './components/ScrollToTop/ScrollToTop';
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import Home from './pages/Home/Home';
import CorporateAV from './pages/CorporateAV/CorporateAV';
import VideoConferencing from './pages/VideoConferencing/VideoConferencing';
import VideoWalls from './pages/VideoWalls/VideoWalls';
import SmartAutomation from './pages/SmartAutomation/SmartAutomation';
import HomeCinema from './pages/HomeCinema/HomeCinema';
import LightingSolutions from './pages/LightingSolutions/LightingSolutions';
import Services from './pages/Services/Services';
import Industries from './pages/Industries/Industries';
import About from './pages/About/About';
import Insights from './pages/Insights/Insights';
import InsightDetail from './pages/Insights/InsightDetail';
import Contact from './pages/Contact/Contact';
import Careers from './pages/Careers/Careers';
import Experience from './pages/Experience/Experience';
import './App.css';

// Direct redirect helper to Admin CMS portal
const AdminRedirect = () => {
  useEffect(() => {
    window.location.href = '/admin';
  }, []);
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
      <p>Redirecting to HYSYS Admin Portal...</p>
    </div>
  );
};

function App() {
  return (
    <Router>
      <ScrollToTop />
      <Navbar />
      <div className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/experience" element={<Experience />} />
          <Route path="/showroom" element={<Experience />} />
          <Route path="/services" element={<Services />} />
          <Route path="/industries" element={<Industries />} />
          <Route path="/about" element={<About />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/insights/:slug" element={<InsightDetail />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/solutions/corporate-av" element={<CorporateAV />} />
          <Route path="/solutions/video-conferencing" element={<VideoConferencing />} />
          <Route path="/solutions/video-walls" element={<VideoWalls />} />
          <Route path="/solutions/smart-automation" element={<SmartAutomation />} />
          <Route path="/solutions/home-cinema" element={<HomeCinema />} />
          <Route path="/solutions/lighting-solutions" element={<LightingSolutions />} />
          <Route path="/login" element={<AdminRedirect />} />
          <Route path="/admin" element={<AdminRedirect />} />
        </Routes>
      </div>
      <Footer />
    </Router>
  );
}

export default App;
