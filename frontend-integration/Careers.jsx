import React, { useEffect } from 'react';
import CareersHero from './components/CareersHero';
import WhyJoinUs from './components/WhyJoinUs';
import OpenPositions from './components/OpenPositions';
import LifeAtHysys from './components/LifeAtHysys';
import CareerApplicationForm from './components/CareerApplicationForm';
import CareersCTA from './components/CareersCTA';
import './Careers.css';

const Careers = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Careers | Audio-Visual & Spatial Visualization Engineering';
  }, []);

  const scrollToApplyForm = () => {
    const el = document.getElementById('apply-form') || document.getElementById('open-positions');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToOpenPositions = () => {
    const el = document.getElementById('open-positions');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToDisciplines = () => {
    const el = document.getElementById('why-join-us');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <main className="page-careers-home-theme">
      {/* 1. HERO SECTION */}
      <CareersHero
        onApplyClick={scrollToOpenPositions}
        onExploreClick={scrollToDisciplines}
      />

      {/* 2. WHY BUILD YOUR CAREER IN SPATIAL AV */}
      <WhyJoinUs />

      {/* 3. OPEN POSITIONS & ACTIVE JOB LISTINGS (LIVE CMS) */}
      <OpenPositions onTalentCommunityClick={scrollToApplyForm} />

      {/* 4. AV & VISUALIZATION DISCIPLINES IN ACTION */}
      <LifeAtHysys />

      {/* 5. DIRECT RESUME INTAKE & APPLICATION FORM */}
      <div id="apply-form">
        <CareerApplicationForm />
      </div>

      {/* 6. FINAL CAREER CTA */}
      <CareersCTA onApplyClick={scrollToOpenPositions} />
    </main>
  );
};

export default Careers;
