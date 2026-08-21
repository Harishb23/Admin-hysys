import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowLeft, FiArrowUpRight, FiClock, FiShare2, FiLayers } from 'react-icons/fi';
import { insightsData } from '../../data/insights';
import { getInsightBySlug } from '../../services/insightService';
import InsightsCTA from './components/InsightsCTA';
import './Insights.css';

const InsightDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [article, setArticle] = useState(() => insightsData.find((a) => a.slug === slug));

  useEffect(() => {
    window.scrollTo(0, 0);
    
    // Try fetching live article from API
    getInsightBySlug(slug)
      .then((res) => {
        if (res?.article) {
          const apiArt = res.article;
          // Format content blocks if returned as string
          let parsedContent = apiArt.content;
          if (typeof apiArt.content === 'string') {
            const paragraphs = apiArt.content.split('\n\n');
            parsedContent = paragraphs.map((p) => {
              if (p.startsWith('# ') || p.startsWith('## ')) {
                return { type: 'heading', text: p.replace(/^#+\s*/, '') };
              }
              if (p.startsWith('> ')) {
                return { type: 'quote', text: p.replace(/^>\s*/, '') };
              }
              return { type: 'paragraph', text: p };
            });
          }

          setArticle({
            id: apiArt.id,
            slug: apiArt.slug,
            title: apiArt.title,
            category: apiArt.category,
            date: apiArt.date || new Date(apiArt.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            readTime: apiArt.readTime || '5 min read',
            image: apiArt.featuredImage || 'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=1200&q=80',
            excerpt: apiArt.excerpt,
            content: Array.isArray(parsedContent) ? parsedContent : [],
            toc: Array.isArray(apiArt.toc) ? apiArt.toc : []
          });
        }
      })
      .catch(() => {
        const local = insightsData.find((a) => a.slug === slug);
        if (local) setArticle(local);
      });
  }, [slug]);

  useEffect(() => {
    if (article) {
      document.title = `${article.title} | HYSYS Insights`;
    }
  }, [article]);

  if (!article) {
    return (
      <div className="ins-not-found cav-container">
        <h2>Insight Article Not Found</h2>
        <p>The requested knowledge article could not be located.</p>
        <Link to="/insights" className="ins-back-btn">
          <FiArrowLeft /> Back to Insights
        </Link>
      </div>
    );
  }

  // Related insights (same category or others excluding current)
  const relatedInsights = insightsData
    .filter((a) => a.id !== article.id)
    .slice(0, 3);

  return (
    <div className="page-insight-detail">
      {/* Article Top Navigation & Breadcrumb */}
      <div className="ins-detail-nav-bar">
        <div className="cav-container">
          <button className="ins-detail-back" onClick={() => navigate('/insights')}>
            <FiArrowLeft />
            <span>Back to Insights</span>
          </button>
        </div>
      </div>

      {/* Article Hero Header */}
      <header className="ins-detail-header">
        <div className="cav-container">
          <div className="ins-detail-header-inner">
            <div className="ins-detail-meta">
              <span className="ins-detail-category">{article.category?.toUpperCase()}</span>
              <span className="ins-detail-dot">•</span>
              <span className="ins-detail-date">{article.date}</span>
              <span className="ins-detail-dot">•</span>
              <span className="ins-detail-readtime"><FiClock /> {article.readTime}</span>
            </div>

            <h1 className="ins-detail-title">{article.title}</h1>
            <p className="ins-detail-excerpt">{article.excerpt}</p>
          </div>
        </div>
      </header>

      {/* Article Featured Image */}
      <div className="ins-detail-hero-media">
        <div className="cav-container">
          <div className="ins-detail-img-wrap">
            <img src={article.image} alt={article.title} className="ins-detail-img" />
          </div>
        </div>
      </div>

      {/* Article Content Layout: TOC Sidebar + Article Body */}
      <div className="ins-detail-content-section">
        <div className="cav-container ins-detail-layout">
          {/* Left Column / Sidebar: Table of Contents */}
          {article.toc && article.toc.length > 0 && (
            <aside className="ins-detail-sidebar">
              <div className="ins-toc-card">
                <span className="ins-toc-heading">TABLE OF CONTENTS</span>
                <nav className="ins-toc-nav">
                  {article.toc.map((item, idx) => (
                    <a key={idx} href={`#${item.id || idx}`} className="ins-toc-link">
                      {item.title}
                    </a>
                  ))}
                </nav>
              </div>
            </aside>
          )}

          {/* Right Column: Article Prose */}
          <main className="ins-detail-prose">
            {Array.isArray(article.content) ? (
              article.content.map((block, bIdx) => {
                if (block.type === 'heading') {
                  return (
                    <h2 key={bIdx} className="ins-prose-h2" id={block.text?.toLowerCase().replace(/\s+/g, '-')}>
                      {block.text}
                    </h2>
                  );
                }
                if (block.type === 'quote') {
                  return (
                    <blockquote key={bIdx} className="ins-prose-quote">
                      <p>{block.text}</p>
                    </blockquote>
                  );
                }
                return (
                  <p key={bIdx} className="ins-prose-p">
                    {block.text}
                  </p>
                );
              })
            ) : (
              <p className="ins-prose-p">{article.content}</p>
            )}
          </main>
        </div>
      </div>

      {/* Related Case Studies Grid */}
      {relatedInsights.length > 0 && (
        <section className="ins-related-section">
          <div className="cav-container">
            <h3 className="ins-related-title">Explore Related Perspectives</h3>
            <div className="ins-related-grid">
              {relatedInsights.map((rel) => (
                <Link key={rel.id} to={`/insights/${rel.slug}`} className="ins-related-card">
                  <img src={rel.image} alt={rel.title} className="ins-related-img" />
                  <div className="ins-related-body">
                    <span className="ins-related-cat">{rel.category}</span>
                    <h4>{rel.title}</h4>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Final CTA */}
      <InsightsCTA />
    </div>
  );
};

export default InsightDetail;
