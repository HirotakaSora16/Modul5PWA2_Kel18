import { useState } from 'react'
import {
  ArrowLeft,
  Star,
  Send,
  Loader,
  Share2,
  Check,
  ThumbsUp,
  ThumbsDown,
  Pencil,
  Trash2,
} from 'lucide-react'
import FavoriteButton from '../common/FavoriteButton'
import { useReviews, useCreateReview } from '../../hooks/useReviews'
import reviewService from '../../services/reviewService'
import { getUserIdentifier } from '../../services/userService'
import { formatPrice, averageRating } from '../../utils/helpers'

const REACTIONS_KEY = 'bore_barrel_review_reactions'
const getStoredReactions = () => {
  try {
    return JSON.parse(localStorage.getItem(REACTIONS_KEY) || '{}')
  } catch {
    return {}
  }
}

export default function GunDetail({ gun, onBack, onEdit, onDelete }) {
  // Multi-Image Gallery (6.6.7)
  const images = (() => {
    if (Array.isArray(gun.images) && gun.images.length > 0) return gun.images
    const raw = gun.image_url || gun.image
    if (typeof raw === 'string' && raw.startsWith('[')) {
      try {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      } catch {
        // fallback ke gambar tunggal
      }
    }
    return [raw || '/guns/pistol.svg']
  })()

  const [activeImgIdx, setActiveImgIdx] = useState(0)
  const [copiedLink, setCopiedLink] = useState(false)

  const category = gun.type || gun.category || '—'
  const caliber = gun.caliber || gun.difficulty || ''
  const price = gun.price ?? gun.cook_time ?? 0
  const currentUserId = getUserIdentifier()

  // Reviews
  const { reviews, loading: reviewsLoading, refetch: refetchReviews } = useReviews(gun.id)
  const { createReview, loading: submitting } = useCreateReview()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [reviewError, setReviewError] = useState('')
  const [reviewSuccess, setReviewSuccess] = useState('')

  // State Edit Review Sendiri (6.6.6)
  const [editingReviewId, setEditingReviewId] = useState(null)
  const [editRating, setEditRating] = useState(5)
  const [editComment, setEditComment] = useState('')

  // State Like / Dislike Review Orang Lain (6.6.6)
  const [reactions, setReactions] = useState(getStoredReactions)

  const avgRating = gun.average_rating || averageRating(reviews)
  const reviewCount = gun.review_count ?? reviews.length

  const handleShareDetail = async () => {
    const url = `${window.location.origin}/?gunId=${encodeURIComponent(gun.id || gun.name)}`
    await navigator.clipboard.writeText(url)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2500)
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    setReviewError('')
    setReviewSuccess('')
    const result = await createReview(gun.id, {
      user_identifier: currentUserId,
      rating,
      comment: comment.trim(),
    })
    if (result) {
      setReviewSuccess('Review submitted!')
      setComment('')
      setRating(5)
      refetchReviews()
    } else {
      setReviewError('Could not submit review.')
    }
  }

  const handleUpdateOwnReview = async (reviewId) => {
    try {
      await reviewService.updateReview(reviewId, {
        rating: editRating,
        comment: editComment.trim(),
      })
      setEditingReviewId(null)
      refetchReviews()
    } catch {
      alert('Gagal memperbarui ulasan.')
    }
  }

  const handleDeleteOwnReview = async (reviewId) => {
    if (!confirm('Hapus ulasan Anda ini?')) return
    try {
      await reviewService.deleteReview(reviewId)
      refetchReviews()
    } catch {
      alert('Gagal menghapus ulasan.')
    }
  }

  const handleReaction = (reviewId, type) => {
    setReactions((prev) => {
      const current = prev[reviewId]
      const next = { ...prev }
      if (current === type) {
        delete next[reviewId]
      } else {
        next[reviewId] = type
      }
      localStorage.setItem(REACTIONS_KEY, JSON.stringify(next))
      return next
    })
  }

  return (
    <div className="detail">
      <button type="button" className="detail-back" onClick={onBack}>
        <ArrowLeft size={18} /> Back to Catalog
      </button>

      {/* Hero + Multi-Image Gallery */}
      <div className="detail-hero">
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <img
            className="detail-img"
            src={images[activeImgIdx] || images[0]}
            alt={gun.name}
          />
          {images.length > 1 && (
            <div style={{ display: 'flex', gap: '8px', padding: '10px', background: '#f7f9fa', overflowX: 'auto' }}>
              {images.map((src, idx) => (
                <img
                  key={idx}
                  src={src}
                  alt={`Thumbnail ${idx + 1}`}
                  onClick={() => setActiveImgIdx(idx)}
                  style={{
                    width: '56px',
                    height: '44px',
                    objectFit: 'cover',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    border: idx === activeImgIdx ? '2px solid var(--brass)' : '1px solid var(--line)',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="detail-info">
          <h1 className="display">{gun.name}</h1>
          <p className="type">
            {category}
            {caliber ? ` · ${caliber}` : ''}
          </p>
          <p className="price detail-price">{formatPrice(price)}</p>
          {avgRating > 0 && (
            <p className="detail-rating">
              <Star size={16} fill="var(--brass)" stroke="var(--brass)" />
              {avgRating.toFixed(1)} ({reviewCount} review{reviewCount !== 1 ? 's' : ''})
            </p>
          )}
          <div className="detail-actions" style={{ flexWrap: 'wrap' }}>
            <FavoriteButton gunId={gun.id || gun.name} />
            <button type="button" className="btn btn--outline" onClick={handleShareDetail}>
              {copiedLink ? <><Check size={16} /> Link Copied</> : <><Share2 size={16} /> Share</>}
            </button>
            {onEdit && (
              <button type="button" className="btn btn--outline" onClick={() => onEdit(gun)}>
                Edit
              </button>
            )}
            {onDelete && (
              <button type="button" className="btn btn--danger" onClick={() => onDelete(gun)}>
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Description */}
      <section className="detail-section">
        <h2>Description</h2>
        <p>{gun.description || 'No description available.'}</p>
      </section>

      {/* Specifications */}
      {gun.ingredients && gun.ingredients.length > 0 && (
        <section className="detail-section">
          <h2>Specifications</h2>
          <ul className="detail-specs">
            {gun.ingredients.map((ing, i) => (
              <li key={ing.id || i}>
                <strong>{ing.name}</strong> — {ing.quantity}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Maintenance Steps */}
      {gun.steps && gun.steps.length > 0 && (
        <section className="detail-section">
          <h2>Assembly / Maintenance Steps</h2>
          <ol className="detail-steps">
            {gun.steps.map((step, i) => (
              <li key={step.id || i}>{step.instruction || step}</li>
            ))}
          </ol>
        </section>
      )}

      {/* Reviews Section */}
      <section className="detail-section">
        <h2>Reviews</h2>
        <form className="review-form" onSubmit={handleSubmitReview}>
          <div className="review-stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className="star-btn"
                onClick={() => setRating(n)}
              >
                <Star
                  size={22}
                  fill={n <= rating ? 'var(--brass)' : 'none'}
                  stroke={n <= rating ? 'var(--brass)' : 'var(--steel)'}
                />
              </button>
            ))}
          </div>
          <textarea
            className="review-input"
            rows="3"
            placeholder="Write a short review (optional)…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
          />
          <button
            type="submit"
            className="btn btn--primary"
            disabled={submitting || !gun.id}
          >
            {submitting ? (
              <><Loader size={16} className="spin" /> Submitting…</>
            ) : (
              <><Send size={16} /> Submit Review</>
            )}
          </button>
          {reviewError && <p className="form-error">{reviewError}</p>}
          {reviewSuccess && <p className="form-success">{reviewSuccess}</p>}
        </form>

        {reviewsLoading ? (
          <p className="detail-loading">Loading reviews…</p>
        ) : reviews.length > 0 ? (
          <ul className="review-list">
            {reviews.map((rev) => {
              const isOwner = String(rev.user_id) === String(currentUserId)
              const userReaction = reactions[rev.id]

              return (
                <li key={rev.id} className="review-item">
                  <div className="review-head">
                    <span className="review-user">
                      {rev.user_identifier || 'Anonymous'} {isOwner && '(You)'}
                    </span>
                    <span className="review-stars-display">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          size={14}
                          fill={i < rev.rating ? 'var(--brass)' : 'none'}
                          stroke={i < rev.rating ? 'var(--brass)' : 'var(--line)'}
                        />
                      ))}
                    </span>
                  </div>

                  {editingReviewId === rev.id ? (
                    <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div className="review-stars">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            className="star-btn"
                            onClick={() => setEditRating(n)}
                          >
                            <Star
                              size={18}
                              fill={n <= editRating ? 'var(--brass)' : 'none'}
                              stroke={n <= editRating ? 'var(--brass)' : 'var(--steel)'}
                            />
                          </button>
                        ))}
                      </div>
                      <textarea
                        className="review-input"
                        rows="2"
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => handleUpdateOwnReview(rev.id)}
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => setEditingReviewId(null)}
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {rev.comment && <p className="review-comment">{rev.comment}</p>}
                      <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                        {isOwner ? (
                          <>
                            <button
                              type="button"
                              className="btn btn--outline btn--sm"
                              onClick={() => {
                                setEditingReviewId(rev.id)
                                setEditRating(rev.rating)
                                setEditComment(rev.comment || '')
                              }}
                            >
                              <Pencil size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn--danger-ghost btn--sm"
                              onClick={() => handleDeleteOwnReview(rev.id)}
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn--outline btn--sm"
                              style={{
                                borderColor: userReaction === 'like' ? 'var(--brass)' : undefined,
                                color: userReaction === 'like' ? 'var(--brass)' : undefined,
                              }}
                              onClick={() => handleReaction(rev.id, 'like')}
                            >
                              <ThumbsUp size={13} /> Like ({userReaction === 'like' ? 1 : 0})
                            </button>
                            <button
                              type="button"
                              className="btn btn--outline btn--sm"
                              style={{
                                borderColor: userReaction === 'dislike' ? '#c0392b' : undefined,
                                color: userReaction === 'dislike' ? '#c0392b' : undefined,
                              }}
                              onClick={() => handleReaction(rev.id, 'dislike')}
                            >
                              <ThumbsDown size={13} /> Dislike ({userReaction === 'dislike' ? 1 : 0})
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="detail-empty">No reviews yet. Be the first!</p>
        )}
      </section>
    </div>
  )
}