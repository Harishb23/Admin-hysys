import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiSearch,
  FiFilter,
  FiMapPin,
  FiBriefcase,
  FiAward,
  FiArrowRight,
  FiEye,
  FiX,
  FiChevronDown,
  FiSend
} from 'react-icons/fi';
import { getOpenJobs } from '../../../services/careerService';
import JobDetailModal from './JobDetailModal';
import JobApplyModal from './JobApplyModal';
import './OpenPositions.css';

const OpenPositions = ({ onTalentCommunityClick }) => {
  const [allJobs, setAllJobs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedExp, setSelectedExp] = useState('All');
  const [selectedLoc, setSelectedLoc] = useState('All');
  const [selectedType, setSelectedType] = useState('All');

  // Modal states
  const [viewingJob, setViewingJob] = useState(null);
  const [applyingJob, setApplyingJob] = useState(null);

  useEffect(() => {
    getOpenJobs()
      .then((res) => {
        if (res?.jobs && Array.isArray(res.jobs) && res.jobs.length > 0) {
          const mapped = res.jobs.map((j) => {
            let reqs = j.requirements;
            let resps = j.responsibilities;
            if (typeof reqs === 'string') {
              try { reqs = JSON.parse(reqs); } catch { reqs = reqs.split('\n').filter(Boolean); }
            }
            if (typeof resps === 'string') {
              try { resps = JSON.parse(resps); } catch { resps = resps.split('\n').filter(Boolean); }
            }

            return {
              id: String(j.id),
              title: j.title,
              department: j.department,
              location: j.location,
              type: j.jobType || j.type || 'Full-time',
              experience: j.experienceLevel || j.experience || '3-5 Years',
              posted: 'Active',
              shortDescription: j.summary || j.shortDescription || '',
              description: j.summary || j.description || '',
              responsibilities: Array.isArray(resps) ? resps : [],
              requirements: Array.isArray(reqs) ? reqs : [],
              skills: Array.isArray(reqs) && reqs.length > 0 ? reqs.slice(0, 4) : ['Engineering', 'System Design'],
              featured: j.order_index === 1 || j.id === 1
            };
          });
          setAllJobs(mapped);
        }
      })
      .catch((err) => {
        console.warn('Using local fallback careers data:', err.message);
      });
  }, []);

  // Compute dynamic filter options from active jobs
  const filterOptions = useMemo(() => {
    const depts = ['All', ...new Set(allJobs.map(j => j.department).filter(Boolean))];
    const exps = ['All', ...new Set(allJobs.map(j => j.experience).filter(Boolean))];
    const locs = ['All', ...new Set(allJobs.map(j => j.location).filter(Boolean))];
    const types = ['All', ...new Set(allJobs.map(j => j.type).filter(Boolean))];

    return {
      departments: depts,
      experiences: exps,
      locations: locs,
      types: types
    };
  }, [allJobs]);

  // Filter logic
  const filteredJobs = useMemo(() => {
    return allJobs.filter((job) => {
      // Search text match
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        job.title?.toLowerCase().includes(query) ||
        job.department?.toLowerCase().includes(query) ||
        job.shortDescription?.toLowerCase().includes(query) ||
        (job.skills && job.skills.some((s) => s.toLowerCase().includes(query)));

      // Dropdown matches
      const matchesDept = selectedDept === 'All' || job.department === selectedDept;
      const matchesExp = selectedExp === 'All' || job.experience === selectedExp;
      const matchesLoc = selectedLoc === 'All' || job.location === selectedLoc;
      const matchesType = selectedType === 'All' || job.type === selectedType;

      return matchesSearch && matchesDept && matchesExp && matchesLoc && matchesType;
    });
  }, [allJobs, searchQuery, selectedDept, selectedExp, selectedLoc, selectedType]);

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedDept !== 'All' ||
    selectedExp !== 'All' ||
    selectedLoc !== 'All' ||
    selectedType !== 'All';

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedDept('All');
    setSelectedExp('All');
    setSelectedLoc('All');
    setSelectedType('All');
  };

  return (
    <section className="open-positions-section" id="open-positions">
      <div className="cav-container">
        
        {/* Section Header */}
        <div className="positions-header">
          <motion.span
            className="positions-eyebrow"
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            CAREER OPPORTUNITIES
          </motion.span>

          <motion.h2
            className="positions-title"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            Open Engineering & Design Positions
          </motion.h2>

          <motion.p
            className="positions-desc"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Join our multidisciplinary team engineering world-class acoustic, visual, and smart automation environments. Explore active openings below or submit your application.
          </motion.p>
        </div>

        {/* Filters and Search Bar */}
        <motion.div
          className="positions-filter-card"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.25 }}
        >
          {/* Search Box */}
          <div className="search-input-wrapper">
            <FiSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search by job title, skill, or discipline..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearchQuery('')}
              >
                <FiX />
              </button>
            )}
          </div>

          {/* Filter Dropdowns Grid */}
          <div className="filter-dropdowns-grid">
            {/* Department */}
            <div className="filter-select-group">
              <label htmlFor="dept-select">Department</label>
              <div className="select-wrapper">
                <select
                  id="dept-select"
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                >
                  {filterOptions.departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="select-arrow" />
              </div>
            </div>

            {/* Experience */}
            <div className="filter-select-group">
              <label htmlFor="exp-select">Experience Level</label>
              <div className="select-wrapper">
                <select
                  id="exp-select"
                  value={selectedExp}
                  onChange={(e) => setSelectedExp(e.target.value)}
                >
                  {filterOptions.experiences.map((exp) => (
                    <option key={exp} value={exp}>
                      {exp}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="select-arrow" />
              </div>
            </div>

            {/* Location */}
            <div className="filter-select-group">
              <label htmlFor="loc-select">Location</label>
              <div className="select-wrapper">
                <select
                  id="loc-select"
                  value={selectedLoc}
                  onChange={(e) => setSelectedLoc(e.target.value)}
                >
                  {filterOptions.locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="select-arrow" />
              </div>
            </div>

            {/* Employment Type */}
            <div className="filter-select-group">
              <label htmlFor="type-select">Employment Type</label>
              <div className="select-wrapper">
                <select
                  id="type-select"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  {filterOptions.types.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="select-arrow" />
              </div>
            </div>
          </div>

          {/* Active Filter Badges & Counter */}
          <div className="filter-meta-bar">
            <div className="results-count">
              Showing <strong>{filteredJobs.length}</strong> {filteredJobs.length === 1 ? 'position' : 'positions'}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                className="clear-filters-btn"
                onClick={clearAllFilters}
              >
                <FiX className="clear-icon" /> Reset Filters
              </button>
            )}
          </div>
        </motion.div>

        {/* Job Cards Grid */}
        <div className="job-listings-container">
          <AnimatePresence mode="popLayout">
            {filteredJobs.length > 0 ? (
              <div className="job-cards-grid">
                {filteredJobs.map((job) => (
                  <motion.div
                    key={job.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.35 }}
                    className={`job-card ${job.featured ? 'is-featured' : ''}`}
                  >
                    {job.featured && (
                      <span className="job-featured-badge">Featured Role</span>
                    )}

                    <div className="job-card-header">
                      <span className="job-dept-pill">{job.department}</span>
                      <span className="job-posted-time">{job.posted}</span>
                    </div>

                    <h3 className="job-title">{job.title}</h3>

                    {/* Metadata Pills */}
                    <div className="job-meta-row">
                      <span className="meta-tag">
                        <FiMapPin className="meta-tag-icon" /> {job.location}
                      </span>
                      <span className="meta-tag">
                        <FiBriefcase className="meta-tag-icon" /> {job.type}
                      </span>
                      <span className="meta-tag">
                        <FiAward className="meta-tag-icon" /> {job.experience}
                      </span>
                    </div>

                    <p className="job-short-desc">{job.shortDescription}</p>

                    {/* Skill Badges */}
                    <div className="job-skills-list">
                      {job.skills && job.skills.slice(0, 5).map((skill, sIdx) => (
                        <span key={sIdx} className="job-skill-badge">
                          {skill}
                        </span>
                      ))}
                      {job.skills && job.skills.length > 5 && (
                        <span className="job-skill-more">+{job.skills.length - 5} more</span>
                      )}
                    </div>

                    {/* CTA Actions */}
                    <div className="job-card-actions">
                      <button
                        type="button"
                        className="btn-view-job"
                        onClick={() => setViewingJob(job)}
                      >
                        <FiEye className="action-btn-icon" />
                        <span>View Job</span>
                      </button>

                      <button
                        type="button"
                        className="btn-apply-job"
                        onClick={() => setApplyingJob(job)}
                      >
                        <span>Apply Now</span>
                        <FiArrowRight className="action-btn-icon" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              /* Empty State */
              <motion.div
                className="jobs-empty-state"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <div className="empty-icon-wrap">
                  <FiFilter />
                </div>
                <h3>No Matching Positions Found</h3>
                <p>
                  We couldn't find any openings matching your exact filter criteria. Try adjusting your search query or reset filters.
                </p>
                <div className="empty-actions">
                  <button
                    type="button"
                    className="btn-reset-empty"
                    onClick={clearAllFilters}
                  >
                    Clear All Filters
                  </button>
                  <button
                    type="button"
                    className="btn-talent-empty"
                    onClick={onTalentCommunityClick}
                  >
                    <FiSend /> Send General Resume
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* Modals */}
      <JobDetailModal
        job={viewingJob}
        isOpen={Boolean(viewingJob)}
        onClose={() => setViewingJob(null)}
        onApplyClick={(jobToApply) => setApplyingJob(jobToApply)}
      />

      <JobApplyModal
        job={applyingJob}
        isOpen={Boolean(applyingJob)}
        onClose={() => setApplyingJob(null)}
      />
    </section>
  );
};

export default OpenPositions;
