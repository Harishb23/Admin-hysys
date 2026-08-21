import React from 'react';
import { Link } from 'react-router-dom';
import { solutionsData } from '../../data/solutions';
import { siteImages } from '../../data/images';
import { contactInfo } from '../../data/contact';
import { FaLinkedinIn, FaInstagram, FaFacebookF, FaYoutube, FaXTwitter } from 'react-icons/fa6';
import { FiLock } from 'react-icons/fi';
import './Footer.css';

const socialIcons = {
  LinkedIn: <FaLinkedinIn />,
  Instagram: <FaInstagram />,
  Facebook: <FaFacebookF />,
  YouTube: <FaYoutube />,
  'X (Twitter)': <FaXTwitter />,
  Twitter: <FaXTwitter />
};

const getSocialClass = (name) => {
  if (name.includes('LinkedIn')) return 'social-linkedin';
  if (name.includes('Instagram')) return 'social-instagram';
  if (name.includes('Facebook')) return 'social-facebook';
  if (name.includes('YouTube')) return 'social-youtube';
  if (name.includes('Twitter') || name.includes('X')) return 'social-x';
  return '';
};

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        
        {/* Main Footer Links */}
        <div className="footer-top">
          
          {/* Brand Column */}
          <div className="footer-col brand-col">
            <div className="footer-logo">
              <img src={siteImages.common.logo} alt="HYSYS Technologies" className="footer-logo-img" />
            </div>
            <p className="brand-desc">
              Intelligent AV, automation and entertainment spaces engineered around you.
            </p>
            <div className="footer-socials">
              {contactInfo.socials.map((soc) => (
                <a
                  key={soc.name}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={soc.name}
                  className={`footer-social-btn ${getSocialClass(soc.name)}`}
                  title={soc.name}
                >
                  {socialIcons[soc.name] || <FaLinkedinIn />}
                </a>
              ))}
            </div>
          </div>

          {/* Links Columns */}
          <div className="footer-col">
            <h4 className="col-title">Solutions</h4>
            <ul className="footer-links">
              {solutionsData.map(sol => (
                <li key={sol.id}><Link to={sol.path}>{sol.title}</Link></li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="col-title">Company</h4>
            <ul className="footer-links">
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/careers">Careers</Link></li>
              <li><Link to="/services">Services</Link></li>
              <li><Link to="/industries">Industries</Link></li>
              <li><Link to="/insights">Insights</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="col-title">Contact</h4>
            <ul className="footer-links">
              <li><a href="tel:+919488875459">+91 94888 75459</a></li>
              <li><a href="tel:+914224223690">+91 422 4223690</a></li>
              <li><a href="mailto:info@hysys.in">info@hysys.in</a></li>
              <li><a href="https://wa.me/919488875459" target="_blank" rel="noopener noreferrer">WhatsApp Support</a></li>
              <li><Link to="/contact">Coimbatore Office</Link></li>
            </ul>
          </div>

        </div>

        {/* Footer Bottom */}
        <div className="footer-bottom">
          <p className="copyright">&copy; 2026 HYSYS Technologies. All rights reserved.</p>
          <div className="legal-links">
            <a href="#privacy">Privacy Policy</a>
            <a href="#terms">Terms & Conditions</a>
            <a href="#sitemap">Sitemap</a>
            <a 
              href="/admin" 
              style={{ 
                color: '#38bdf8', 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '4px',
                fontWeight: '600' 
              }}
            >
              <FiLock size={12} /> Admin Login
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
