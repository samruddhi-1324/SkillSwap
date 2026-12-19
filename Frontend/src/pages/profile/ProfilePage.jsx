import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../../components/common/Avatar';
import { EditIcon, MapPinIcon } from '../../components/common/Icons';

export function ProfilePage() {
  const { currentUser, profileMode, setProfileMode, updateProfile, setActivePage } =
    useApp();

  const [form, setForm] = useState({
    name: currentUser.name,
    headline: currentUser.headline,
    location: currentUser.location,
    bio: currentUser.bio,
    experience: currentUser.experience,
    education: currentUser.education || '',
    interestsText: currentUser.interests.join(', '),
  });
  const [errors, setErrors] = useState({});

  const startEdit = (mode = 'edit') => {
    setForm({
      name: currentUser.name,
      headline: currentUser.headline,
      location: currentUser.location,
      bio: currentUser.bio,
      experience: currentUser.experience,
      education: currentUser.education || '',
      interestsText: currentUser.interests.join(', '),
    });
    setErrors({});
    setProfileMode(mode);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required.';
    if (!form.headline.trim()) errs.headline = 'Headline is required.';
    if (!form.bio.trim()) errs.bio = 'About text is required.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const interests = form.interestsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    updateProfile({
      name: form.name.trim(),
      headline: form.headline.trim(),
      location: form.location.trim() || 'Portland, OR',
      bio: form.bio.trim(),
      experience: form.experience.trim(),
      education: form.education.trim(),
      interests,
    });
  };

  if (profileMode === 'edit' || profileMode === 'create') {
    const isCreate = profileMode === 'create';
    return (
      <div className="stack-lg">
        <div className="page-header-block">
          <h1 className="page-h1">
            {isCreate ? 'Create profile' : 'Edit profile'}
          </h1>
          <p className="page-lead">
            Update your background, interests, and experience so peers can match with you.
          </p>
        </div>

        <div className="card">
          <form onSubmit={handleSave} noValidate>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Full name</label>
                <input
                  type="text"
                  className={`form-input ${errors.name ? 'error' : ''}`}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Role / Headline</label>
              <input
                type="text"
                className={`form-input ${errors.headline ? 'error' : ''}`}
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
              />
              {errors.headline && <span className="form-error">{errors.headline}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">About</label>
              <textarea
                rows={4}
                className={`form-textarea ${errors.bio ? 'error' : ''}`}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
              {errors.bio && <span className="form-error">{errors.bio}</span>}
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Work experience</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.experience}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Education</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.education}
                  onChange={(e) => setForm({ ...form, education: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Personal interests (comma separated)</label>
              <input
                type="text"
                className="form-input"
                value={form.interestsText}
                onChange={(e) => setForm({ ...form, interestsText: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              {!isCreate && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setProfileMode('view')}
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="btn btn-primary">
                {isCreate ? 'Save & continue' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="page-header-block">
        <h1 className="page-h1">My profile</h1>
      </div>

      {/* Top Profile Summary Card (matches Figma) */}
      <div className="card" style={{ padding: 24 }}>
        <div className="flex-between">
          <div className="flex-center" style={{ gap: 16 }}>
            <Avatar
              name={currentUser.name}
              src={currentUser.avatarUrl}
              color={currentUser.avatarColor}
              size={92}
            />
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 32,
                  fontWeight: 700,
                  letterSpacing: '-0.03em',
                  lineHeight: 1.15,
                }}
              >
                {currentUser.name}
              </h2>
              <div
                style={{
                  color: 'var(--text-muted)',
                  fontWeight: 500,
                  fontSize: 15,
                  marginTop: 4,
                }}
              >
                {currentUser.headline}
              </div>
              <div
                className="flex-center"
                style={{ gap: 5, marginTop: 4, color: 'var(--text-muted)', fontSize: 13 }}
              >
                <MapPinIcon size={14} /> {currentUser.location}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => startEdit('edit')}
          >
            <EditIcon size={16} /> Edit Profile
          </button>
        </div>
      </div>

      {/* Two-column Detail Layout (matches Figma) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.35fr 1fr',
          gap: 18,
          alignItems: 'start',
        }}
      >
        <div className="stack-md">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 8 }}>
              About
            </h3>
            <p style={{ margin: 0, color: 'var(--text-muted)', lineHeight: 1.6 }}>
              {currentUser.bio}
            </p>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 6 }}>
              Work experience
            </h3>
<<<<<<< HEAD
            {currentUser.experience ? (
              <>
                <div style={{ fontWeight: 600, fontSize: 15 }}>
                  {currentUser.experience.split('—')[0]?.trim()}
                </div>
                {currentUser.experience.includes('—') && (
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                    {currentUser.experience.split('—')[1]?.trim()}
                  </div>
                )}
              </>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Not added yet
              </div>
            )}
=======
            <div style={{ fontWeight: 600, fontSize: 15 }}>
              {currentUser.experience.split('—')[0]?.trim() || 'Product Designer'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              {currentUser.experience.split('—')[1]?.trim() || 'Juniper Studio (2022 – Present)'}
            </div>
>>>>>>> origin/master

            <div className="divider" />

            <h3 className="card-title" style={{ marginBottom: 6 }}>
              Education
            </h3>
<<<<<<< HEAD
            {currentUser.education ? (
              <>
                <div style={{ fontWeight: 600, fontSize: 15 }}>
                  {currentUser.education.split('—')[0]?.trim()}
                </div>
                {currentUser.education.includes('—') && (
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                    {currentUser.education.split('—')[1]?.trim()}
                  </div>
                )}
              </>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Not added yet
              </div>
            )}
=======
            <div style={{ fontWeight: 600, fontSize: 15 }}>
              {(currentUser.education || 'BFA, Graphic Design').split('—')[0]?.trim()}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              {(currentUser.education || 'Portland State University (2016 – 2020)')
                .split('—')[1]
                ?.trim() || 'Portland State University (2016 – 2020)'}
            </div>
>>>>>>> origin/master
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Skills & interests</h3>
            <button
              type="button"
              className="btn btn-sm"
              style={{
                backgroundColor: 'var(--bg-tint)',
                color: 'var(--primary-600)',
              }}
              onClick={() => setActivePage('skills')}
            >
              Manage skills
            </button>
          </div>

          <div className="stack-md">
            <div>
              <div className="form-label" style={{ marginBottom: 8 }}>
                Skills I can teach
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {currentUser.skillsTeach.map((sk) => (
                  <span key={sk.id} className="badge badge-blue">
                    {sk.name}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="form-label" style={{ marginBottom: 8 }}>
                Skills I want to learn
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {currentUser.skillsLearn.map((sk) => (
                  <span key={sk.id} className="badge badge-blue">
                    {sk.name}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="form-label" style={{ marginBottom: 8 }}>
                Personal interests
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {currentUser.interests.map((item) => (
                  <span key={item} className="badge badge-blue">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
