import { useState } from 'react'
import {
  Shield,
  Copy,
  Check,
  Save,
  Heart,
  FileText,
  Camera,
  Play,
  Edit3,
  X,
  RotateCcw,
  Trash2,
  Info,
  MapPin,
} from 'lucide-react'
import userService from '../services/userService'
import { useFavorites } from '../hooks/useFavorites'
import {
  getArchivedGuns,
  restoreGun,
  removeArchivedPermanently,
} from '../utils/archiveStorage'
import gunService from '../services/gunService'

export default function ProfilePage({ onReplaySplash }) {
  const [profile, setProfile] = useState(() => userService.getUserProfile())
  const [username, setUsername] = useState(profile.username || 'Shooter')
  const [bio, setBio] = useState(profile.bio || '')
  const [avatar, setAvatar] = useState(profile.avatar || null)
  const [copied, setCopied] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [showEditModal, setShowEditModal] = useState(false)

  const { favorites } = useFavorites()

  // Membaca seluruh draft dari localStorage secara langsung
  const readAllLocalDrafts = () => {
    const items = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.includes('draft') && !key.endsWith('_ts')) {
        try {
          const parsed = JSON.parse(localStorage.getItem(key))
          if (parsed && typeof parsed === 'object') {
            items.push({ id: key, data: parsed })
          }
        } catch {
          // Abaikan jika bukan JSON
        }
      }
    }
    return items
  }

  // Daftar Draft dari localStorage
  const [drafts, setDrafts] = useState(() => readAllLocalDrafts())

  // Daftar Arsip (Soft Delete)
  const [archivedList, setArchivedList] = useState(() => getArchivedGuns())

  const handleCopyId = () => {
    if (profile.userId) {
      navigator.clipboard.writeText(profile.userId)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleAvatarChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const base64 = event.target.result
      setAvatar(base64)
      userService.updateAvatar(base64)
      setFeedback('Avatar updated.')
      setTimeout(() => setFeedback(''), 3000)
    }
    reader.readAsDataURL(file)
  }

  const handleSaveProfile = (e) => {
    e.preventDefault()
    const updated = {
      ...profile,
      username: username.trim() || 'Shooter',
      bio: bio.trim(),
      avatar,
    }
    const result = userService.saveUserProfile(updated)
    if (result.success) {
      setProfile(result.data)
      setShowEditModal(false)
      setFeedback('Profile successfully updated.')
      setTimeout(() => setFeedback(''), 3000)
    }
  }

  const handleDeleteDraft = (key) => {
    localStorage.removeItem(key)
    localStorage.removeItem(`${key}_ts`)
    setDrafts(readAllLocalDrafts())
  }

  const handleRestoreArchive = (id) => {
    restoreGun(id)
    setArchivedList(getArchivedGuns())
    setFeedback('Katalog berhasil dipulihkan ke daftar utama.')
    setTimeout(() => setFeedback(''), 3000)
  }

  const handlePermanentDelete = async (id) => {
    if (!confirm('Hapus katalog ini secara permanen?')) return
    removeArchivedPermanently(id)
    setArchivedList(getArchivedGuns())
    if (!String(id).startsWith('local-')) {
      try {
        await gunService.deleteGun(id)
      } catch {
        // Abaikan jika hanya tersimpan lokal
      }
    }
    setFeedback('Katalog dihapus permanen.')
    setTimeout(() => setFeedback(''), 3000)
  }

  return (
    <div className="profile-page">
      <section
        className="masthead"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1 className="display">Operator Profile</h1>
          <p className="lede">
            Operator credentials, drafts, archived items, and armory information.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => setShowEditModal(true)}
          >
            <Edit3 size={14} /> Edit Profile
          </button>
          {onReplaySplash && (
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={onReplaySplash}
            >
              <Play size={14} /> Replay Intro
            </button>
          )}
        </div>
      </section>

      {feedback && (
        <div className="toast toast--success">
          <Check size={18} /> {feedback}
        </div>
      )}

      {/* Operator Card */}
      <div className="profile-card">
        <div className="profile-card-top">
          <div className="avatar-wrap">
            {avatar ? (
              <img src={avatar} alt={profile.username} className="avatar-img" />
            ) : (
              <div className="avatar-placeholder">
                <Shield size={36} stroke="var(--brass)" />
              </div>
            )}
            <label htmlFor="avatar-file-input" className="avatar-upload-btn" title="Upload avatar">
              <Camera size={14} />
              <input
                id="avatar-file-input"
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden-file-input"
              />
            </label>
          </div>
          <div className="profile-identity">
            <h2 className="display">{profile.username || 'Shooter'}</h2>
            {profile.bio && (
              <p style={{ margin: '0 0 8px', color: 'var(--steel)', fontSize: '0.9rem' }}>
                {profile.bio}
              </p>
            )}
            <div className="profile-id-row">
              <span className="mono-badge">{profile.userId}</span>
              <button type="button" className="icon-btn" onClick={handleCopyId}>
                {copied ? <Check size={14} color="var(--brass)" /> : <Copy size={14} />}
              </button>
            </div>
          </div>
        </div>

        <div className="profile-stats">
          <div className="stat-item">
            <Heart size={20} className="stat-icon" stroke="var(--brass)" />
            <div className="stat-val">{favorites.length}</div>
            <div className="stat-label">Procurement Favorites</div>
          </div>
          <div className="stat-item">
            <FileText size={20} className="stat-icon" stroke="var(--steel)" />
            <div className="stat-val">{drafts.length}</div>
            <div className="stat-label">Saved Offline Drafts</div>
          </div>
        </div>
      </div>

      {/* SECTION: Daftar Draft Katalog */}
      <div className="card-box">
        <h3 className="card-box-title">Saved Katalog Drafts ({drafts.length})</h3>
        <p className="card-box-desc">Daftar rancangan katalog yang tersimpan di penyimpanan lokal.</p>
        {drafts.length === 0 ? (
          <p style={{ color: 'var(--steel)', fontSize: '0.9rem' }}>Belum ada draft katalog.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {drafts.map((d) => (
              <li
                key={d.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 14px',
                  background: 'var(--paper)',
                  borderRadius: '4px',
                  border: '1px solid var(--line)',
                }}
              >
                <div>
                  <strong>{d.data?.formData?.name || `Draft (${d.id})`}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--steel)' }}>
                    {d.data?.formData?.type || 'Hardware'} · Saved at{' '}
                    {d.data?.savedAt ? new Date(d.data.savedAt).toLocaleString() : '-'}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn--danger-ghost btn--sm"
                  onClick={() => handleDeleteDraft(d.id)}
                >
                  <Trash2 size={14} /> Hapus Draft
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* SECTION: Arsip Katalog (Soft Delete) */}
      <div className="card-box">
        <h3 className="card-box-title">Archived Catalog ({archivedList.length})</h3>
        <p className="card-box-desc">
          Katalog yang diarsipkan disembunyikan dari daftar utama. Anda dapat memulihkan atau menghapusnya secara permanen.
        </p>
        {archivedList.length === 0 ? (
          <p style={{ color: 'var(--steel)', fontSize: '0.9rem' }}>Tidak ada katalog yang diarsipkan.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {archivedList.map((item) => (
              <li
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  padding: '12px 14px',
                  background: 'var(--paper)',
                  borderRadius: '4px',
                  border: '1px solid var(--line)',
                }}
              >
                <div>
                  <strong>{item.name}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--steel)' }}>
                    {item.type} · {item.caliber}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => handleRestoreArchive(item.id)}
                  >
                    <RotateCcw size={14} /> Pulihkan
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => handlePermanentDelete(item.id)}
                  >
                    <Trash2 size={14} /> Hapus Permanen
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* SECTION: About & Contact (Pindahan dari Navbar) */}
      <div className="form-grid">
        <div className="card-box" style={{ marginBottom: 0 }}>
          <h3 className="card-box-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Info size={18} stroke="var(--brass)" /> About Bore &amp; Barrel
          </h3>
          <p style={{ color: 'var(--steel)', fontSize: '0.92rem', lineHeight: 1.5, margin: 0 }}>
            Bore &amp; Barrel sells a short, honest list of firearms. Each piece is priced
            from the bench — no markup theatre, no filler.
          </p>
        </div>

        <div className="card-box" style={{ marginBottom: 0 }}>
          <h3 className="card-box-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={18} stroke="var(--brass)" /> Contact &amp; Shop
          </h3>
          <p style={{ color: 'var(--steel)', fontSize: '0.92rem', lineHeight: 1.5, margin: 0 }}>
            123 Range Road. Open Tuesday to Saturday, 10 to 6. Call (555) 010-0100.
          </p>
        </div>
      </div>

      {/* POP-UP MODAL: Edit Profile */}
      {showEditModal && (
        <div className="modal-backdrop" onClick={() => setShowEditModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="modal-title display">Edit Operator Profile</h3>
              <button type="button" className="icon-btn" onClick={() => setShowEditModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group">
                <label htmlFor="prof-name" className="form-label">Callsign / Operator Alias</label>
                <input
                  id="prof-name"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="prof-bio" className="form-label">Armory Notes / Bio</label>
                <textarea
                  id="prof-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="form-textarea"
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn--outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary">
                  <Save size={15} /> Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}