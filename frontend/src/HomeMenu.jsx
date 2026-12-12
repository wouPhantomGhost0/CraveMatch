import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  ArrowRight,
  Flame,
  Sparkles,
  FolderOpen,
  MapPin,
  BookOpen,
  X,
  Compass,
  PenSquare,
  Trash2,
  Edit3,
  Image as ImageIcon,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { TRENDING_GUIDES } from './shared/appData';
import {
  fetchBlogPosts,
  createBlogPost,
  updateBlogPost,
  deleteBlogPost,
  updateRestaurantGooglePhoto,
  createStaffAccount,
} from './api';
import './HomeMenu.css';

export default function HomeMenu({
  user,
  featuredSpots = [],
  onCreateSession,
  onJoinSession,
  onOpenExplore,
  onOpenLobbies,
}) {
  const [roomCode, setRoomCode] = useState('');
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [activePostModal, setActivePostModal] = useState(null);
  const [activeGuideModal, setActiveGuideModal] = useState(null);
  const [showAllPostsModal, setShowAllPostsModal] = useState(false);

  // Admin / Restaurant Owner Studio state
  const isStaff = user?.role === 'admin' || user?.role === 'restaurant_owner';
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState('post'); // 'post' | 'photo' | 'account'
  const [editingPostId, setEditingPostId] = useState(null);
  const [postForm, setPostForm] = useState({
    title: '',
    subtitle: '',
    restaurantName: user?.managedRestaurant || '',
    restaurantLocation: 'Digos City, Davao del Sur',
    priceRange: '₱150 – ₱350',
    coverImage: '',
    highlightTip: '',
    content: '',
  });
  const [photoForm, setPhotoForm] = useState({
    restaurantName: user?.managedRestaurant || '',
    googleMapsImageUrl: '',
  });
  const [ownerForm, setOwnerForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'restaurant_owner',
    managedRestaurant: '',
  });
  const [studioFeedback, setStudioFeedback] = useState('');
  const [studioError, setStudioError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const data = await fetchBlogPosts();
      setPosts(data);
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    if (user?.managedRestaurant) {
      setPostForm((prev) => ({ ...prev, restaurantName: user.managedRestaurant }));
      setPhotoForm((prev) => ({ ...prev, restaurantName: user.managedRestaurant }));
    }
  }, [user]);

  const handleJoin = (e) => {
    e.preventDefault();
    if (roomCode.trim()) {
      onJoinSession(roomCode.trim().toUpperCase());
    }
  };

  const resetPostForm = () => {
    setEditingPostId(null);
    setPostForm({
      title: '',
      subtitle: '',
      restaurantName: user?.managedRestaurant || '',
      restaurantLocation: 'Digos City, Davao del Sur',
      priceRange: '₱150 – ₱350',
      coverImage: '',
      highlightTip: '',
      content: '',
    });
  };

  const handleSavePost = async (e) => {
    e.preventDefault();
    setStudioError('');
    setStudioFeedback('');
    setSubmitting(true);
    try {
      if (editingPostId) {
        await updateBlogPost(editingPostId, {
          ...postForm,
          authorEmail: user.email,
        });
        setStudioFeedback('Featured blog post updated!');
      } else {
        await createBlogPost({
          ...postForm,
          authorEmail: user.email,
        });
        setStudioFeedback('Featured blog post published to Home!');
      }
      resetPostForm();
      await loadPosts();
    } catch (err) {
      setStudioError(err.message || 'Could not save blog post.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditPost = (post) => {
    setEditingPostId(post._id);
    setStudioTab('post');
    setStudioOpen(true);
    setStudioError('');
    setStudioFeedback('');
    setPostForm({
      title: post.title || '',
      subtitle: post.subtitle || '',
      restaurantName: post.restaurantName || user?.managedRestaurant || '',
      restaurantLocation: post.restaurantLocation || 'Digos City, Davao del Sur',
      priceRange: post.priceRange || '₱150 – ₱350',
      coverImage: post.coverImage || '',
      highlightTip: post.highlightTip || '',
      content: post.content || '',
    });
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this featured blog post?')) return;
    try {
      await deleteBlogPost(postId, user.email);
      if (activePostModal?._id === postId) setActivePostModal(null);
      await loadPosts();
    } catch (err) {
      alert(err.message || 'Could not delete post.');
    }
  };

  const handleSaveGooglePhoto = async (e, autoFetchGoogle = false) => {
    if (e) e.preventDefault();
    setStudioError('');
    setStudioFeedback('');
    setSubmitting(true);
    try {
      const res = await updateRestaurantGooglePhoto({
        actorEmail: user.email,
        restaurantName: photoForm.restaurantName,
        googleMapsImageUrl: autoFetchGoogle ? '' : photoForm.googleMapsImageUrl,
        autoFetchGoogle,
      });
      setStudioFeedback(`Saved real Google Maps photo for ${res.restaurantName}!`);
      setPhotoForm((prev) => ({ ...prev, googleMapsImageUrl: '' }));
      await loadPosts();
    } catch (err) {
      setStudioError(err.message || 'Could not update Google Maps photo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateOwnerAccount = async (e) => {
    e.preventDefault();
    setStudioError('');
    setStudioFeedback('');
    setSubmitting(true);
    try {
      const created = await createStaffAccount({
        ...ownerForm,
        adminEmail: user.email,
      });
      setStudioFeedback(`Created ${created.role} account for ${created.name} (${created.email})!`);
      setOwnerForm({
        name: '',
        email: '',
        password: '',
        role: 'restaurant_owner',
        managedRestaurant: '',
      });
    } catch (err) {
      setStudioError(err.message || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const featuredPosts = posts.slice(0, 2);
  const trendingGuide = TRENDING_GUIDES[0];

  const canManagePost = (post) =>
    user?.role === 'admin' ||
    (user?.role === 'restaurant_owner' && post?.authorEmail === user?.email);

  return (
    <main className="home-page">
      <div className="home-header-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <h1 className="page-title">HOME</h1>
          {user?.role === 'admin' && (
            <span className="spot-tile-badge" style={{ background: '#111827', color: '#fff' }}>
              <ShieldCheck size={12} style={{ marginRight: '0.25rem', verticalAlign: 'middle' }} />
              SITE ADMIN
            </span>
          )}
          {user?.role === 'restaurant_owner' && (
            <span className="spot-tile-badge" style={{ background: '#ea580c', color: '#fff' }}>
              <Store size={12} style={{ marginRight: '0.25rem', verticalAlign: 'middle' }} />
              RESTAURANT OWNER · {user.managedRestaurant}
            </span>
          )}
        </div>
        <p>
          Welcome back, <strong>{user?.name || 'Foodie'}</strong> — create a new dining lobby or
          enter an invite code to match.
        </p>
      </div>

      {/* Admin & Restaurant Owner Blog Management Bar */}
      {isStaff && (
        <section
          className="cm-card"
          style={{
            marginBottom: '1.25rem',
            padding: '1rem 1.25rem',
            border: '1px solid #fed7aa',
            background: '#fffaf5',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <strong style={{ fontSize: '0.96rem', color: '#9a3412' }}>
                {user.role === 'admin'
                  ? 'Site Admin & Maintainer Console'
                  : `Restaurant Owner Blog Studio (${user.managedRestaurant})`}
              </strong>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                Publish featured blog posts about your restaurant and update real Google Maps photos.
              </p>
            </div>

            <button
              type="button"
              className="cm-btn-orange"
              style={{ height: '40px' }}
              onClick={() => {
                setStudioOpen((prev) => !prev);
                setStudioError('');
                setStudioFeedback('');
              }}
            >
              <PenSquare size={16} />
              {studioOpen ? 'Hide Blog Studio' : 'Manage Featured Blog'}
            </button>
          </div>

          {studioOpen && (
            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #fed7aa' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <button
                  type="button"
                  className={studioTab === 'post' ? 'cm-btn-dark' : 'cm-btn-outline'}
                  style={{ height: '36px', fontSize: '0.84rem' }}
                  onClick={() => setStudioTab('post')}
                >
                  <PenSquare size={14} />
                  {editingPostId ? 'Edit Blog Post' : 'Write Blog Post'}
                </button>
                <button
                  type="button"
                  className={studioTab === 'photo' ? 'cm-btn-dark' : 'cm-btn-outline'}
                  style={{ height: '36px', fontSize: '0.84rem' }}
                  onClick={() => setStudioTab('photo')}
                >
                  <ImageIcon size={14} />
                  Google Maps Photo
                </button>
                {user.role === 'admin' && (
                  <button
                    type="button"
                    className={studioTab === 'account' ? 'cm-btn-dark' : 'cm-btn-outline'}
                    style={{ height: '36px', fontSize: '0.84rem' }}
                    onClick={() => setStudioTab('account')}
                  >
                    <ShieldCheck size={14} />
                    Add Owner / Admin
                  </button>
                )}
              </div>

              {studioFeedback && (
                <div
                  style={{
                    background: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    color: '#065f46',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '8px',
                    fontSize: '0.86rem',
                    marginBottom: '0.85rem',
                  }}
                >
                  {studioFeedback}
                </div>
              )}
              {studioError && <div className="error-banner">{studioError}</div>}

              {studioTab === 'post' && (
                <form onSubmit={handleSavePost} style={{ display: 'grid', gap: '0.75rem' }}>
                  <div className="auth-two-col">
                    <div>
                      <label className="field-label">BLOG POST HEADLINE *</label>
                      <input
                        type="text"
                        className="cm-input"
                        placeholder="e.g. New Barkada Ramen & Gyoza Combo!"
                        value={postForm.title}
                        onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="field-label">RESTAURANT NAME *</label>
                      <input
                        type="text"
                        className="cm-input"
                        placeholder="e.g. The Nook, Digos City"
                        value={postForm.restaurantName}
                        disabled={user.role === 'restaurant_owner' && Boolean(user.managedRestaurant)}
                        onChange={(e) =>
                          setPostForm({ ...postForm, restaurantName: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="auth-two-col">
                    <div>
                      <label className="field-label">SUBTITLE / PROMO TAGLINE</label>
                      <input
                        type="text"
                        className="cm-input"
                        placeholder="Short summary shown on the featured card"
                        value={postForm.subtitle}
                        onChange={(e) => setPostForm({ ...postForm, subtitle: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="field-label">GOOGLE MAPS PHOTO URL (OPTIONAL)</label>
                      <input
                        type="url"
                        className="cm-input"
                        placeholder="Paste Google Maps image URL (or leave blank to auto-fetch)"
                        value={postForm.coverImage}
                        onChange={(e) => setPostForm({ ...postForm, coverImage: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="auth-two-col">
                    <div>
                      <label className="field-label">LOCATION</label>
                      <input
                        type="text"
                        className="cm-input"
                        placeholder="Quezon Avenue, Digos City"
                        value={postForm.restaurantLocation}
                        onChange={(e) =>
                          setPostForm({ ...postForm, restaurantLocation: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="field-label">PRICE RANGE</label>
                      <input
                        type="text"
                        className="cm-input"
                        placeholder="₱150 – ₱350"
                        value={postForm.priceRange}
                        onChange={(e) => setPostForm({ ...postForm, priceRange: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="field-label">BLOG STORY / ANNOUNCEMENT *</label>
                    <textarea
                      className="cm-input"
                      rows={3}
                      style={{ height: 'auto', paddingTop: '0.6rem' }}
                      placeholder="Write about your restaurant's specialty dishes, student promos, or group dining atmosphere..."
                      value={postForm.content}
                      onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <label className="field-label">OWNER / INSIDER TIP</label>
                    <input
                      type="text"
                      className="cm-input"
                      placeholder="e.g. Best Seller: Creamy Chicken Pesto Pasta & Brown Sugar Iced Latte"
                      value={postForm.highlightTip}
                      onChange={(e) => setPostForm({ ...postForm, highlightTip: e.target.value })}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <button
                      type="submit"
                      className="cm-btn-orange"
                      style={{ height: '42px' }}
                      disabled={submitting}
                    >
                      {submitting
                        ? 'SAVING...'
                        : editingPostId
                        ? 'UPDATE BLOG POST'
                        : 'PUBLISH TO FEATURED'}
                    </button>
                    {editingPostId && (
                      <button
                        type="button"
                        className="cm-btn-outline"
                        style={{ height: '42px' }}
                        onClick={resetPostForm}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>
              )}

              {studioTab === 'photo' && (
                <form onSubmit={(e) => handleSaveGooglePhoto(e, false)} style={{ display: 'grid', gap: '0.75rem' }}>
                  <div className="auth-two-col">
                    <div>
                      <label className="field-label">RESTAURANT NAME *</label>
                      <input
                        type="text"
                        className="cm-input"
                        placeholder="Exact restaurant name (e.g. The Nook, Digos City)"
                        value={photoForm.restaurantName}
                        disabled={user.role === 'restaurant_owner' && Boolean(user.managedRestaurant)}
                        onChange={(e) =>
                          setPhotoForm({ ...photoForm, restaurantName: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div>
                      <label className="field-label">REAL GOOGLE MAPS IMAGE URL</label>
                      <input
                        type="url"
                        className="cm-input"
                        placeholder="https://lh3.googleusercontent.com/..."
                        value={photoForm.googleMapsImageUrl}
                        onChange={(e) =>
                          setPhotoForm({ ...photoForm, googleMapsImageUrl: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <button
                      type="submit"
                      className="cm-btn-orange"
                      style={{ height: '40px' }}
                      disabled={submitting}
                    >
                      Save Google Maps Photo URL
                    </button>
                    <button
                      type="button"
                      className="cm-btn-dark"
                      style={{ height: '40px' }}
                      disabled={submitting}
                      onClick={() => handleSaveGooglePhoto(null, true)}
                    >
                      Auto-Fetch via Google Places API
                    </button>
                  </div>
                </form>
              )}

              {studioTab === 'account' && user.role === 'admin' && (
                <form onSubmit={handleCreateOwnerAccount} style={{ display: 'grid', gap: '0.75rem' }}>
                  <div className="auth-two-col">
                    <div>
                      <label className="field-label">OWNER / ADMIN DISPLAY NAME *</label>
                      <input
                        type="text"
                        className="cm-input"
                        placeholder="e.g. Baybayin Owner"
                        value={ownerForm.name}
                        onChange={(e) => setOwnerForm({ ...ownerForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="field-label">GMAIL ADDRESS *</label>
                      <input
                        type="email"
                        className="cm-input"
                        placeholder="owner@gmail.com"
                        value={ownerForm.email}
                        onChange={(e) => setOwnerForm({ ...ownerForm, email: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="auth-two-col">
                    <div>
                      <label className="field-label">PASSWORD (6+ CHARS) *</label>
                      <input
                        type="text"
                        className="cm-input"
                        placeholder="Owner1234!"
                        value={ownerForm.password}
                        onChange={(e) => setOwnerForm({ ...ownerForm, password: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="field-label">ROLE &amp; LINKED RESTAURANT</label>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <select
                          className="cm-input"
                          style={{ maxWidth: '175px' }}
                          value={ownerForm.role}
                          onChange={(e) => setOwnerForm({ ...ownerForm, role: e.target.value })}
                        >
                          <option value="restaurant_owner">Restaurant Owner</option>
                          <option value="admin">Site Admin</option>
                        </select>
                        <input
                          type="text"
                          className="cm-input"
                          placeholder="Restaurant Name (for Owners)"
                          value={ownerForm.managedRestaurant}
                          onChange={(e) =>
                            setOwnerForm({ ...ownerForm, managedRestaurant: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <button
                      type="submit"
                      className="cm-btn-orange"
                      style={{ height: '40px' }}
                      disabled={submitting}
                    >
                      Create Owner / Admin Account
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>
      )}

      {/* Primary Action Grid */}
      <section className="home-actions-grid">
        {/* Left: Start a Room Lobby */}
        <div className="home-action-box highlight">
          <div>
            <h2 className="home-action-title">START A ROOM LOBBY</h2>
            <p className="home-action-sub">
              Create a new session, invite friends, set your PHP budget &amp; allergies, and start
              matching spots.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="cm-btn-orange"
              style={{ flex: 1, minWidth: '185px', height: '46px' }}
              onClick={onCreateSession}
            >
              <Plus size={18} />
              create a new session
            </button>

            <button
              type="button"
              className="cm-btn-outline"
              style={{ height: '46px' }}
              onClick={onOpenLobbies}
            >
              <FolderOpen size={17} />
              My Lobbies
            </button>
          </div>
        </div>

        {/* Right: Join With a Code */}
        <div className="home-action-box">
          <div>
            <h2 className="home-action-title">JOIN WITH A CODE</h2>
            <p className="home-action-sub">
              Got a 6-character lobby code from your group host? Enter it below to jump in.
            </p>
          </div>

          <form onSubmit={handleJoin} className="home-join-row">
            <input
              type="text"
              className="home-code-input"
              placeholder="ex. 123ABC"
              maxLength={6}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
            />
            <button type="submit" className="cm-btn-dark" style={{ height: '46px' }}>
              JOIN <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </section>

      {/* Featured Restaurant Blog Posts & Trending Guide Showcase */}
      <section className="showcase-grid">
        {/* Left: FEATURED BLOG POSTS */}
        <div>
          <div
            className="showcase-section-label"
            style={{ justifyContent: 'space-between', width: '100%' }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <Sparkles size={16} color="#f97316" />
              FEATURED BLOG POSTS
            </span>
            {posts.length > 2 && (
              <button
                type="button"
                onClick={() => setShowAllPostsModal(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#ea580c',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                View all ({posts.length}) →
              </button>
            )}
          </div>

          <div className="featured-pair">
            {loadingPosts && posts.length === 0 ? (
              <div className="cm-card" style={{ padding: '1.25rem', gridColumn: '1 / -1' }}>
                Loading featured restaurant blog posts...
              </div>
            ) : (
              featuredPosts.map((post) => (
                <div
                  key={post._id}
                  className="spot-tile"
                  onClick={() => setActivePostModal(post)}
                >
                  <img src={post.coverImage} alt={post.title} />
                  <div className="spot-tile-overlay">
                    <span className="spot-tile-badge">
                      {post.authorRole === 'admin' ? 'ADMIN BLOG' : 'OWNER BLOG'}
                    </span>
                    <h3>{post.title}</h3>
                    <p>
                      {post.restaurantName} · By {post.authorName}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: TRENDING FOOD GUIDE */}
        <div>
          <div className="showcase-section-label">
            <Flame size={16} color="#f97316" />
            TRENDING GUIDE
          </div>
          {trendingGuide && (
            <div
              className="spot-tile"
              style={{ height: 'calc(100% - 28px)' }}
              onClick={() => setActiveGuideModal(trendingGuide)}
            >
              <img src={trendingGuide.image} alt={trendingGuide.title} />
              <div className="spot-tile-overlay">
                <span className="spot-tile-badge">{trendingGuide.badge}</span>
                <h3>{trendingGuide.title}</h3>
                <p>{trendingGuide.subtitle}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Modal 1: Full Restaurant Blog Post Reader */}
      {activePostModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(17, 24, 39, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
          onClick={() => setActivePostModal(null)}
        >
          <div
            className="cm-card"
            style={{
              maxWidth: '560px',
              width: '100%',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: 0,
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close blog post"
              onClick={() => setActivePostModal(null)}
              style={{
                position: 'absolute',
                top: '0.85rem',
                right: '0.85rem',
                width: '34px',
                height: '34px',
                borderRadius: '999px',
                border: 'none',
                background: 'rgba(255,255,255,0.92)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            <img
              src={activePostModal.coverImage}
              alt={activePostModal.title}
              style={{ width: '100%', height: '220px', objectFit: 'cover', display: 'block' }}
            />

            <div style={{ padding: '1.35rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  marginBottom: '0.4rem',
                  flexWrap: 'wrap',
                }}
              >
                <span className="spot-tile-badge">
                  {activePostModal.authorRole === 'admin'
                    ? 'SITE ADMIN POST'
                    : 'RESTAURANT OWNER BLOG'}
                </span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Posted by <strong>{activePostModal.authorName}</strong>
                  {activePostModal.createdAt
                    ? ` · ${new Date(activePostModal.createdAt).toLocaleDateString()}`
                    : ''}
                </span>
              </div>

              <h2 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>
                {activePostModal.title}
              </h2>

              {activePostModal.subtitle && (
                <p style={{ fontSize: '0.88rem', color: '#ea580c', fontWeight: 600, marginBottom: '0.45rem' }}>
                  {activePostModal.subtitle}
                </p>
              )}

              <p
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.88rem',
                  color: 'var(--text-muted)',
                  marginBottom: '0.85rem',
                }}
              >
                <MapPin size={14} color="#f97316" />
                <strong>{activePostModal.restaurantName}</strong> ({activePostModal.restaurantLocation}) ·{' '}
                <strong>{activePostModal.priceRange}</strong>
              </p>

              <p style={{ fontSize: '0.94rem', lineHeight: 1.6, marginBottom: '0.9rem', whiteSpace: 'pre-line' }}>
                {activePostModal.content}
              </p>

              {activePostModal.highlightTip && (
                <div
                  style={{
                    background: '#fff7ed',
                    border: '1px solid #fed7aa',
                    borderRadius: '10px',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.86rem',
                    color: '#9a3412',
                    marginBottom: '1.1rem',
                  }}
                >
                  {activePostModal.highlightTip}
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="cm-btn-orange"
                  style={{ flex: 1, height: '42px' }}
                  onClick={() => {
                    const matched = featuredSpots.find((s) =>
                      s.name.toLowerCase().includes(activePostModal.restaurantName.toLowerCase())
                    );
                    setActivePostModal(null);
                    onOpenExplore &&
                      onOpenExplore(
                        matched || {
                          name: activePostModal.restaurantName,
                          location: activePostModal.restaurantLocation,
                          priceRange: activePostModal.priceRange,
                          image: activePostModal.coverImage,
                          about: activePostModal.content,
                        }
                      );
                  }}
                >
                  <Compass size={16} />
                  View Restaurant in Explore
                </button>

                {canManagePost(activePostModal) && (
                  <>
                    <button
                      type="button"
                      className="cm-btn-outline"
                      style={{ height: '42px' }}
                      onClick={() => {
                        const target = activePostModal;
                        setActivePostModal(null);
                        handleEditPost(target);
                      }}
                    >
                      <Edit3 size={15} />
                      Edit
                    </button>
                    <button
                      type="button"
                      className="cm-btn-outline"
                      style={{ height: '42px', color: '#dc2626', borderColor: '#fecaca' }}
                      onClick={() => handleDeletePost(activePostModal._id)}
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: All Featured Blog Posts Directory */}
      {showAllPostsModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(17, 24, 39, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
          onClick={() => setShowAllPostsModal(false)}
        >
          <div
            className="cm-card"
            style={{
              maxWidth: '640px',
              width: '100%',
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: '1.35rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.2rem' }}>All Restaurant Owner &amp; Admin Blog Posts</h2>
              <button
                type="button"
                className="cm-btn-outline"
                style={{ height: '34px', padding: '0 0.75rem' }}
                onClick={() => setShowAllPostsModal(false)}
              >
                Close
              </button>
            </div>
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {posts.map((p) => (
                <div
                  key={p._id}
                  style={{
                    display: 'flex',
                    gap: '0.85rem',
                    padding: '0.75rem',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    setShowAllPostsModal(false);
                    setActivePostModal(p);
                  }}
                >
                  <img
                    src={p.coverImage}
                    alt={p.title}
                    style={{ width: '92px', height: '74px', objectFit: 'cover', borderRadius: '8px' }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.75rem', color: '#ea580c', fontWeight: 700 }}>
                      {p.restaurantName} · By {p.authorName}
                    </div>
                    <strong style={{ fontSize: '0.96rem', display: 'block' }}>{p.title}</strong>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      {p.subtitle || p.content.slice(0, 95)}...
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Trending Dining Guide Article */}
      {activeGuideModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(17, 24, 39, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
          onClick={() => setActiveGuideModal(null)}
        >
          <div
            className="cm-card"
            style={{
              maxWidth: '580px',
              width: '100%',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: 0,
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close article"
              onClick={() => setActiveGuideModal(null)}
              style={{
                position: 'absolute',
                top: '0.85rem',
                right: '0.85rem',
                width: '34px',
                height: '34px',
                borderRadius: '999px',
                border: 'none',
                background: 'rgba(255,255,255,0.92)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            <img
              src={activeGuideModal.image}
              alt={activeGuideModal.title}
              style={{ width: '100%', height: '200px', objectFit: 'cover', display: 'block' }}
            />

            <div style={{ padding: '1.45rem' }}>
              <span className="spot-tile-badge" style={{ marginBottom: '0.5rem' }}>
                <BookOpen size={12} style={{ marginRight: '0.3rem', verticalAlign: 'middle' }} />
                {activeGuideModal.badge}
              </span>

              <h2 style={{ fontSize: '1.28rem', marginTop: '0.4rem', marginBottom: '0.25rem' }}>
                {activeGuideModal.title}
              </h2>
              <p
                style={{
                  fontSize: '0.84rem',
                  color: 'var(--text-muted)',
                  marginBottom: '0.9rem',
                }}
              >
                {activeGuideModal.subtitle}
              </p>

              <p
                style={{
                  fontSize: '0.94rem',
                  lineHeight: 1.6,
                  marginBottom: '1rem',
                  paddingBottom: '0.9rem',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                {activeGuideModal.summary}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {activeGuideModal.sections.map((sec, idx) => (
                  <div key={idx}>
                    <h3 style={{ fontSize: '0.98rem', marginBottom: '0.25rem' }}>{sec.heading}</h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                      {sec.body}
                    </p>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '0.65rem',
                  marginTop: '1.35rem',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  className="cm-btn-orange"
                  style={{ flex: 1, height: '42px' }}
                  onClick={() => {
                    setActiveGuideModal(null);
                    onOpenExplore && onOpenExplore(null);
                  }}
                >
                  <Compass size={16} />
                  Explore Recommended Spots
                </button>
                <button
                  type="button"
                  className="cm-btn-outline"
                  style={{ height: '42px' }}
                  onClick={() => setActiveGuideModal(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}