# React Frontend Integration Guide: Hysys Technologies

This guide shows how to wire your React frontend (such as `LightingConfigurator.jsx`, `Careers.jsx`, `Insights.jsx`, and `Contact.jsx`) to the Hysys Backend API.

---

## 1. Quick Setup in React Project

### Step 1: Add Environment Variable to your React App
In your React project root (`.env` or `.env.local`):

**For Vite (React):**
```env
VITE_API_URL=http://localhost:5000/api
# In production on cPanel:
# VITE_API_URL=https://api.yourdomain.com/api
```

**For Create React App / Next.js:**
```env
REACT_APP_API_URL=http://localhost:5000/api
# or NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### Step 2: Copy the Helper Files
Copy the two files from `frontend-integration/` into your React `src/` folder:
- Copy `frontend-integration/hysysApi.js` ➔ `src/api/hysysApi.js`
- Copy `frontend-integration/useHysys.js` ➔ `src/hooks/useHysys.js`

---

## 2. Integration Examples

### Example A: Lighting Configurator (`LightingConfigurator.jsx`)

```jsx
import React, { useState } from 'react';
import { useInquirySubmit } from '../hooks/useHysys'; // or direct HysysApi import

export default function LightingConfigurator() {
  const [roomType, setRoomType] = useState('Living Room');
  const [selectedFixtures, setSelectedFixtures] = useState([]);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const { submitConfigurator, submitting, success, error } = useInquirySubmit();

  const handleSaveAndSubmit = async (e) => {
    e.preventDefault();

    const configuratorPayload = {
      fullName: contactName,
      email: contactEmail,
      phone: contactPhone,
      roomType: roomType,
      configuration: {
        room: roomType,
        fixtures: selectedFixtures,
        dimmingProtocol: 'DALI-2 / KNX',
        circadianEnabled: true
      },
      notes: 'Custom Lighting scene designed via website configurator.'
    };

    try {
      await submitConfigurator(configuratorPayload);
      alert('Your lighting configuration has been sent to our architectural lighting team!');
    } catch (err) {
      alert(`Error submitting configuration: ${err.message}`);
    }
  };

  return (
    <form onSubmit={handleSaveAndSubmit}>
      {/* Your Lighting Configurator UI elements */}
      <input 
        type="text" 
        placeholder="Your Name" 
        value={contactName} 
        onChange={e => setContactName(e.target.value)} 
        required 
      />
      <input 
        type="email" 
        placeholder="Email Address" 
        value={contactEmail} 
        onChange={e => setContactEmail(e.target.value)} 
        required 
      />
      <input 
        type="tel" 
        placeholder="Phone" 
        value={contactPhone} 
        onChange={e => setContactPhone(e.target.value)} 
      />

      <button type="submit" disabled={submitting}>
        {submitting ? 'Submitting Design...' : 'Request Quotation & Design Blueprint'}
      </button>

      {success && <p className="success-msg">Submitted successfully! Our lighting specialists will reach out.</p>}
      {error && <p className="error-msg">{error}</p>}
    </form>
  );
}
```

---

### Example B: Careers & Resume Intake (`Careers.jsx`)

```jsx
import React, { useState } from 'react';
import { useJobs, useCareerApply } from '../hooks/useHysys';

export default function Careers() {
  const { jobs, loading, error } = useJobs();
  const { apply, submitting } = useCareerApply();

  const [selectedJob, setSelectedJob] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [formData, setFormData] = useState({
    FullName: '',
    Email: '',
    PhoneNumber: '',
    PortfolioUrl: '',
    ExperienceLevel: '3-5 Years',
    CoverNote: ''
  });

  const handleApply = async (e) => {
    e.preventDefault();
    if (!resumeFile) {
      alert('Please select a resume file (PDF or DOCX)');
      return;
    }

    try {
      await apply({ ...formData, jobId: selectedJob?.id }, resumeFile);
      alert('Application submitted successfully!');
      setSelectedJob(null);
    } catch (err) {
      alert(`Submission failed: ${err.message}`);
    }
  };

  if (loading) return <div>Loading career openings...</div>;

  return (
    <div className="careers-container">
      <h2>Open Positions at Hysys Technologies</h2>
      <div className="job-list">
        {jobs.map(job => (
          <div key={job.id} className="job-card">
            <h3>{job.title}</h3>
            <p><strong>Department:</strong> {job.department} | <strong>Location:</strong> {job.location}</p>
            <p>{job.summary}</p>
            <button onClick={() => setSelectedJob(job)}>Apply for this Position</button>
          </div>
        ))}
      </div>

      {selectedJob && (
        <div className="modal">
          <form onSubmit={handleApply}>
            <h3>Apply for {selectedJob.title}</h3>
            <input 
              type="text" 
              placeholder="Full Name" 
              required 
              onChange={e => setFormData({ ...formData, FullName: e.target.value })} 
            />
            <input 
              type="email" 
              placeholder="Email" 
              required 
              onChange={e => setFormData({ ...formData, Email: e.target.value })} 
            />
            <input 
              type="file" 
              accept=".pdf,.doc,.docx" 
              required 
              onChange={e => setResumeFile(e.target.files[0])} 
            />
            <button type="submit" disabled={submitting}>
              {submitting ? 'Uploading Resume...' : 'Submit Application'}
            </button>
            <button type="button" onClick={() => setSelectedJob(null)}>Cancel</button>
          </form>
        </div>
      )}
    </div>
  );
}
```

---

### Example C: Insights / Articles & Case Studies (`Insights.jsx`)

```jsx
import React from 'react';
import { useInsights } from '../hooks/useHysys';
import { Link } from 'react-router-dom';

export default function Insights() {
  const { articles, pagination, loading } = useInsights({ limit: 6 });

  if (loading) return <div>Loading articles...</div>;

  return (
    <div className="insights-grid">
      {articles.map(art => (
        <article key={art.id} className="article-card">
          <img src={art.featuredImage} alt={art.title} />
          <span className="category-tag">{art.category}</span>
          <h3>{art.title}</h3>
          <p>{art.excerpt}</p>
          <div className="meta">
            <span>{art.date}</span> • <span>{art.readTime}</span>
          </div>
          <Link to={`/insights/${art.slug}`}>Read Case Study →</Link>
        </article>
      ))}
    </div>
  );
}
```
