import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';
import Button from '../Button/Button';
import { FiChevronDown, FiGlobe, FiArrowRight, FiMenu, FiX, FiArrowLeft, FiLock } from 'react-icons/fi';
import { solutionsData } from '../../data/solutions';
import { siteImages } from '../../data/images';

const Navbar = () => {
  const [activeLink, setActiveLink] = useState('Home');
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSolutionsOpen, setMobileSolutionsOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const links = [
    { name: 'Home', isDropdown: false, path: '/' },
    { name: 'Experience', isDropdown: false, path: '/experience' },
    { name: 'Solutions', isDropdown: true, path: '/solutions/corporate-av' },
    { name: 'Industries', isDropdown: false, path: '/industries' },
    { name: 'Services', isDropdown: false, path: '/services' },
    { name: 'About', isDropdown: false, path: '/about' },
    { name: 'Careers', isDropdown: false, path: '/careers' },
    { name: 'Insights', isDropdown: false, path: '/insights' },
    { name: 'Contact', isDropdown: false, path: '/contact' },
  ];

  const isLinkActive = (link) => {
    if (link.name === 'Solutions') {
      return location.pathname.startsWith('/solutions');
    }
    return location.pathname === link.path || activeLink === link.name;
  };

  return (
    <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`}>
      <div className="navbar-container">
        {/* Logo Section */}
        <Link to="/" className="navbar-logo" onClick={() => setActiveLink('Home')}>
          <img src={siteImages.common.logo} alt="HYSYS Technologies" className="navbar-logo-img" />
        </Link>

        {/* Navigation Links */}
        <ul className="navbar-links desktop-only">
          {links.map((link) => (
            <li
              key={link.name}
              className={`nav-item ${isLinkActive(link) ? 'active' : ''} ${link.isDropdown ? 'has-dropdown' : ''}`}
              onClick={() => setActiveLink(link.name)}
            >
              <Link to={link.path}>
                {link.name}
                {link.isDropdown && <FiChevronDown className="dropdown-icon" />}
              </Link>
              
              {/* Mega Menu for Solutions */}
              {link.name === 'Solutions' && (
                <div className="mega-menu">
                  <div className="mega-menu-inner">
                    <div className="mega-menu-left">
                      <span className="mega-menu-label">OUR SOLUTIONS</span>
                      <div className="mega-menu-grid">
                        {solutionsData.map((item) => (
                          <Link to={item.path} className="mega-menu-item" key={item.id}>
                            <div className="mega-item-header">
                              <h4>{item.title}</h4>
                              <FiArrowRight className="mega-arrow" />
                            </div>
                            <p>{item.shortDescription}</p>
                          </Link>
                        ))}
                      </div>
                    </div>
                    <div className="mega-menu-right">
                      <p>Experience your space live</p>
                      <Link to="/experience">
                        <Button variant="primary" icon={true}>Experience Showroom</Button>
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>

        {/* CTA Buttons (Admin Login + Design Your Space) */}
        <div className="navbar-cta desktop-only">
          <a
            href="http://localhost:5000/admin"
            target="_blank"
            rel="noopener noreferrer"
            className="navbar-admin-btn"
            title="Open HYSYS Admin CMS Portal"
          >
            <FiLock size={13} />
            <span>Admin Portal</span>
          </a>

          <Link to="/experience">
            <Button variant="primary" icon={true} className="navbar-btn-space">
              Design Your Space
            </Button>
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <div className="mobile-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <FiX size={28} /> : <FiMenu size={28} />}
        </div>
      </div>

      {/* Mobile Drawer (Uses .mobile-menu CSS class so it stays hidden on desktop) */}
      <div className={`mobile-menu ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="mobile-menu-inner">
          {links.map((link) => (
            <div key={link.name} className="mobile-nav-item">
              {link.isDropdown ? (
                <div 
                  className="mobile-nav-link" 
                  onClick={() => setMobileSolutionsOpen(true)}
                >
                  {link.name} <FiArrowRight />
                </div>
              ) : (
                <Link 
                  to={link.path} 
                  className="mobile-nav-link"
                  onClick={() => {
                    setActiveLink(link.name);
                    setMobileMenuOpen(false);
                  }}
                >
                  {link.name}
                </Link>
              )}
            </div>
          ))}
          <div className="mobile-cta" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link to="/experience" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="primary" icon={true} className="navbar-btn-space">
                Design Your Space
              </Button>
            </Link>

            <a
              href="http://localhost:5000/admin"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                textAlign: 'center',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '14px',
                color: '#0b68ba',
                textDecoration: 'none',
                background: '#f1f5f9',
                border: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: '600'
              }}
            >
              <FiLock /> Admin Portal Login
            </a>
          </div>
        </div>
      </div>

      {/* Mobile Solutions Overlay */}
      <div className={`mobile-solutions-overlay ${mobileSolutionsOpen ? 'open' : ''}`}>
        <div className="mobile-solutions-header">
          <button className="back-btn" onClick={() => setMobileSolutionsOpen(false)}>
            <FiArrowLeft /> Back
          </button>
          <span>OUR SOLUTIONS</span>
        </div>
        <div className="mobile-solutions-list">
          {solutionsData.map((sol) => (
            <Link 
              to={sol.path} 
              key={sol.id} 
              className="mobile-sol-item"
              onClick={() => {
                setMobileSolutionsOpen(false);
                setMobileMenuOpen(false);
              }}
            >
              <div className="mobile-sol-title">
                {sol.title} <FiArrowRight />
              </div>
              <p>{sol.shortDescription}</p>
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
