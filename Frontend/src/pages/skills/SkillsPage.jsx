import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  SKILL_CATEGORIES,
  SKILL_SUBCATEGORIES_BY_CATEGORY,
} from '../../data/mockData';
import { Modal } from '../../components/common/Modal';
import {
  BookOpenIcon,
  EditIcon,
  InfoIcon,
  PlusIcon,
  TrashIcon,
} from '../../components/common/Icons';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export function SkillsPage() {
  const { currentUser, addSkill, updateSkill, removeSkill, setActivePage } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const defaultCategory = SKILL_CATEGORIES[0];
  const defaultSubcategories = SKILL_SUBCATEGORIES_BY_CATEGORY[defaultCategory] || [];

  const [form, setForm] = useState({
    name: defaultSubcategories[0] || '',
    category: defaultCategory,
    customCategory: '',
    customName: '',
    level: 'Intermediate',
    mode: 'teach',
    courseSessions: 3,
    price: '',
    description: '',
  });
  const [errors, setErrors] = useState({});

  const availableSubcategories =
    form.category === '__other__'
      ? []
      : SKILL_SUBCATEGORIES_BY_CATEGORY[form.category] || [];

  const openAddModal = (mode) => {
    setEditingSkill(null);
    const cat = SKILL_CATEGORIES[0];
    const subs = SKILL_SUBCATEGORIES_BY_CATEGORY[cat] || [];
    setForm({
      name: subs[0] || '__other__',
      category: cat,
      customCategory: '',
      customName: '',
      level: mode === 'teach' ? 'Intermediate' : 'Beginner',
      mode,
      courseSessions: 3,
      price: '',
      description: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (skill) => {
    setEditingSkill(skill);
    const isKnownCat = SKILL_CATEGORIES.includes(skill.category);
    const subs = isKnownCat ? SKILL_SUBCATEGORIES_BY_CATEGORY[skill.category] || [] : [];
    const isKnownName = isKnownCat && subs.includes(skill.name);
    setForm({
      name: isKnownName ? skill.name : '__other__',
      category: isKnownCat ? skill.category : '__other__',
      customCategory: isKnownCat ? '' : skill.category || '',
      customName: isKnownName ? '' : skill.name || '',
      level: skill.level,
      mode: skill.mode,
      courseSessions: skill.courseSessions || 3,
      price: skill.price != null ? String(skill.price) : '',
      description: skill.description,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleCategoryChange = (nextCategory) => {
    const subs =
      nextCategory === '__other__'
        ? []
        : SKILL_SUBCATEGORIES_BY_CATEGORY[nextCategory] || [];
    setForm((prev) => ({
      ...prev,
      category: nextCategory,
      customCategory: nextCategory === '__other__' ? prev.customCategory : '',
      name: nextCategory === '__other__' ? '__other__' : subs[0] || '__other__',
      customName: nextCategory === '__other__' ? prev.customName : '',
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    const resolvedCategory =
      form.category === '__other__' ? form.customCategory.trim() : form.category;
    const resolvedName =
      form.name === '__other__' ? form.customName.trim() : form.name.trim();

    if (!resolvedCategory) {
      errs.category = 'Please enter a category name.';
    }
    if (!resolvedName) {
      errs.name = 'Please select a subcategory or enter a custom skill name.';
    } else if (form.category !== '__other__' && form.name !== '__other__') {
      const validSubs = SKILL_SUBCATEGORIES_BY_CATEGORY[form.category] || [];
      if (!validSubs.includes(resolvedName)) {
        errs.name = `${resolvedName} is not a valid subcategory under ${form.category}.`;
      }
    }
    if (form.mode === 'teach' && form.price !== '' && (Number.isNaN(Number(form.price)) || Number(form.price) < 0)) {
      errs.price = 'Enter a valid amount (0 or higher).';
    }
    if (!form.description.trim()) errs.description = 'Short description is required.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const normalizedPrice =
      form.mode === 'teach' && form.price !== '' ? Number(form.price) : null;

    if (editingSkill) {
      updateSkill(editingSkill.id, editingSkill.mode, {
        name: resolvedName,
        category: resolvedCategory,
        level: form.level,
        courseSessions:
          editingSkill.mode === 'teach' ? Number(form.courseSessions) || 3 : undefined,
        price: editingSkill.mode === 'teach' ? normalizedPrice : undefined,
        description: form.description.trim(),
      });
    } else {
      addSkill({
        name: resolvedName,
        category: resolvedCategory,
        level: form.level,
        mode: form.mode,
        courseSessions:
          form.mode === 'teach' ? Number(form.courseSessions) || 3 : undefined,
        price: form.mode === 'teach' ? normalizedPrice : undefined,
        description: form.description.trim(),
      });
    }
    setModalOpen(false);
  };

  const renderSkillRow = (skill) => (
    <div
      key={skill.id}
      className="flex-between"
      style={{
        padding: '12px 0',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14.5, color: 'var(--text-primary)' }}>
          {skill.name}
        </div>
        {skill.description && (
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
            {skill.description}
          </div>
        )}
      </div>
      <div className="flex-center" style={{ gap: 8, flexWrap: 'wrap' }}>
        {skill.mode === 'teach' && skill.price != null && Number(skill.price) > 0 && (
          <span className="badge badge-amber">₹{Number(skill.price)}</span>
        )}
        {skill.mode === 'teach' && (
          <span className="badge badge-green">
            {skill.courseSessions || 3} sessions
          </span>
        )}
        <span className="badge badge-blue">{skill.level}</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ padding: '6px 8px' }}
          onClick={() => openEditModal(skill)}
          aria-label={`Edit ${skill.name}`}
        >
          <EditIcon size={14} />
        </button>
        <button
          type="button"
          className="btn btn-danger btn-sm"
          style={{ padding: '6px 8px' }}
          onClick={() => setDeleteTarget(skill)}
          aria-label={`Remove ${skill.name}`}
        >
          <TrashIcon size={14} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="stack-lg">
      <div className="page-header-block">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ padding: '4px 0', marginBottom: 6 }}
          onClick={() => setActivePage('profile')}
        >
          ← Back to profile
        </button>
        <h1 className="page-h1">My skills</h1>
        <p className="page-lead">
          Manage what you can teach and what you want to learn.
        </p>
      </div>

      {/* Side-by-Side Figma Cards */}
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="flex-center" style={{ gap: 12, marginBottom: 14 }}>
            <div className="stat-icon">
              <BookOpenIcon size={18} />
            </div>
            <div>
              <h2 className="card-title">Skills I can teach</h2>
              <p className="card-subtitle">What you can help others learn.</p>
            </div>
          </div>

          <div>
            {currentUser.skillsTeach.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                No teaching skills added yet.
              </p>
            ) : (
              currentUser.skillsTeach.map(renderSkillRow)
            )}
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%', marginTop: 14 }}
            onClick={() => openAddModal('teach')}
          >
            <PlusIcon size={15} /> Add teaching skill
          </button>
        </div>

        <div className="card">
          <div className="flex-center" style={{ gap: 12, marginBottom: 14 }}>
            <div className="stat-icon">
              <BookOpenIcon size={18} />
            </div>
            <div>
              <h2 className="card-title">Skills I want to learn</h2>
              <p className="card-subtitle">What you’d like to practice with others.</p>
            </div>
          </div>

          <div>
            {currentUser.skillsLearn.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                No learning goals added yet.
              </p>
            ) : (
              currentUser.skillsLearn.map(renderSkillRow)
            )}
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%', marginTop: 14 }}
            onClick={() => openAddModal('learn')}
          >
            <PlusIcon size={15} /> Add learning skill
          </button>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 10 }}
            onClick={() => setActivePage('discovery')}
          >
            Find a teacher
          </button>
        </div>
      </div>

      {/* Choose your current level banner (matches Figma) */}
      <div className="info-banner">
        <div className="flex-center" style={{ gap: 8, marginBottom: 10 }}>
          <InfoIcon size={17} color="var(--primary-600)" />
          <strong>Choose your current level</strong>
        </div>
        <div className="grid-3">
          <div>
            <div style={{ fontWeight: 600 }}>Beginner</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Learning the basics.
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 600 }}>Intermediate</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Can work independently.
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 600 }}>Advanced</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Can handle complex tasks.
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingSkill
            ? 'Edit a skill'
            : `Add a ${form.mode === 'teach' ? 'teaching' : 'learning'} skill`
        }
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" form="skill-form" className="btn btn-primary">
              {editingSkill ? 'Save changes' : 'Add skill'}
            </button>
          </>
        }
      >
        <form id="skill-form" onSubmit={handleSubmit} noValidate>
          {!editingSkill && (
            <div className="form-group">
              <label className="form-label">Skill type</label>
              <select
                className="form-select"
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value })}
              >
                <option value="teach">Skill I can teach</option>
                <option value="learn">Skill I want to learn</option>
              </select>
            </div>
          )}

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className={`form-select ${errors.category ? 'error' : ''}`}
                value={form.category}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__other__">Other</option>
              </select>
              {form.category === '__other__' && (
                <input
                  type="text"
                  className={`form-input ${errors.category ? 'error' : ''}`}
                  style={{ marginTop: 8 }}
                  value={form.customCategory}
                  onChange={(e) => setForm({ ...form, customCategory: e.target.value })}
                  placeholder="Enter custom category..."
                />
              )}
              {errors.category && <span className="form-error">{errors.category}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Subcategory / Skill</label>
              <select
                className={`form-select ${errors.name ? 'error' : ''}`}
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                    customName: e.target.value === '__other__' ? form.customName : '',
                  })
                }
              >
                {availableSubcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
                <option value="__other__">Other</option>
              </select>
              {form.name === '__other__' && (
                <input
                  type="text"
                  className={`form-input ${errors.name ? 'error' : ''}`}
                  style={{ marginTop: 8 }}
                  value={form.customName}
                  onChange={(e) => setForm({ ...form, customName: e.target.value })}
                  placeholder="Enter custom skill name..."
                />
              )}
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Proficiency level</label>
              <select
                className="form-select"
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            {form.mode === 'teach' && (
              <div className="form-group">
                <label className="form-label">Number of sessions for this course</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  className="form-input"
                  value={form.courseSessions}
                  onChange={(e) =>
                    setForm({ ...form, courseSessions: Number(e.target.value) })
                  }
                />
              </div>
            )}
          </div>

          {form.mode === 'teach' && (
            <div className="form-group">
              <label className="form-label">Paid tutoring amount (₹) — optional</label>
              <input
                type="number"
                min={0}
                step="1"
                className={`form-input ${errors.price ? 'error' : ''}`}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="e.g. 500 (for learners who prefer to pay instead of swapping)"
              />
              {errors.price && <span className="form-error">{errors.price}</span>}
            </div>
          )}

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Description</label>
            <textarea
              rows={3}
              className={`form-textarea ${errors.description ? 'error' : ''}`}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Camera basics, composition, and more."
            />
            {errors.description && (
              <span className="form-error">{errors.description}</span>
            )}
          </div>
        </form>
      </Modal>

      {/* Remove Skill Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove skill"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                removeSkill(deleteTarget.id, deleteTarget.mode);
                setDeleteTarget(null);
              }}
            >
              Remove
            </button>
          </>
        }
      >
        {deleteTarget && (
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Are you sure you want to remove <strong>{deleteTarget.name}</strong> from
            your skills?
          </p>
        )}
      </Modal>
    </div>
  );
}
