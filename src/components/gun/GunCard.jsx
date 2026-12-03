import { useState } from 'react'
import { Share2, Archive, Check } from 'lucide-react'
import FavoriteButton from '../common/FavoriteButton'
import { formatPrice, truncate } from '../../utils/helpers'

export default function GunCard({ gun, onSelect, onEdit, onDelete, onArchive }) {
  const [copied, setCopied] = useState(false)
  const imgSrc = gun.images?.[0] || gun.image_url || gun.image || '/guns/pistol.svg'
  const category = gun.type || gun.category || '—'
  const caliber = gun.caliber || gun.difficulty || ''
  const price = gun.price ?? gun.cook_time ?? 0

  const handleShare = async (e) => {
    e.stopPropagation()
    const shareUrl = `${window.location.origin}/?gunId=${encodeURIComponent(gun.id || gun.name)}`
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${gun.name} — Bore & Barrel`,
          text: `Check out ${gun.name} (${category} · ${caliber})`,
          url: shareUrl,
        })
        return
      } catch {
        // Fallback ke clipboard jika dibatalkan
      }
    }
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <li className="card">
      <button
        type="button"
        className="card-btn"
        onClick={() => onSelect(gun)}
        aria-label={`View ${gun.name}`}
      >
        <img
          className="card-img"
          src={imgSrc}
          alt={gun.name}
          width="240"
          height="180"
          loading="lazy"
        />
        <span className="name display">{gun.name}</span>
        <span className="type">
          {category}
          {caliber ? ` · ${caliber}` : ''}
        </span>
        {gun.description && (
          <span className="card-desc">{truncate(gun.description, 72)}</span>
        )}
        <span className="price">{formatPrice(price)}</span>
      </button>

      <div className="card-actions">
        <button
          type="button"
          className="card-act-btn"
          onClick={handleShare}
          title="Share Link"
          aria-label={`Share ${gun.name}`}
        >
          {copied ? <Check size={14} color="green" /> : <Share2 size={14} />}
        </button>
        <FavoriteButton gunId={gun.id || gun.name} />
        {onArchive && (
          <button
            type="button"
            className="card-act-btn"
            onClick={(e) => {
              e.stopPropagation()
              onArchive(gun)
            }}
            title="Arsipkan"
            aria-label={`Archive ${gun.name}`}
          >
            <Archive size={14} />
          </button>
        )}
        {onEdit && (
          <button
            type="button"
            className="card-act-btn"
            onClick={(e) => {
              e.stopPropagation()
              onEdit(gun)
            }}
            title="Edit"
          >
            ✏️
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            className="card-act-btn card-act-btn--danger"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(gun)
            }}
            title="Delete"
          >
            🗑️
          </button>
        )}
      </div>
    </li>
  )
}