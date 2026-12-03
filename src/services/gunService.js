import { apiClient, IS_SUPABASE } from '../config/api'

// --- Query Cache (TTL 5 menit) ---
const QUERY_CACHE = new Map()
const CACHE_TTL_MS = 5 * 60 * 1000

const getCachedQuery = (key) => {
  const entry = QUERY_CACHE.get(key)
  if (!entry) return null
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    QUERY_CACHE.delete(key)
    return null
  }
  return entry.data
}

const setCachedQuery = (key, data) => {
  QUERY_CACHE.set(key, { data, timestamp: Date.now() })
}

export const invalidateGunCache = () => {
  QUERY_CACHE.clear()
}

// --- Normalizer (Mendukung Multi-Image) ---
export const normalizeProduct = (item) => {
  if (!item) return null

  let specsList = []
  if (Array.isArray(item.specs)) {
    specsList = item.specs.map((s, idx) => {
      if (typeof s === 'string') {
        const colonIndex = s.indexOf(':')
        if (colonIndex > -1) {
          return {
            id: `spec-${idx}`,
            name: s.substring(0, colonIndex).trim(),
            quantity: s.substring(colonIndex + 1).trim(),
          }
        }
        return { id: `spec-${idx}`, name: 'Specification', quantity: s.trim() }
      }
      return s
    })
  } else if (Array.isArray(item.ingredients)) {
    specsList = item.ingredients
  }

  const stepsList =
    Array.isArray(item.steps) && item.steps.length > 0
      ? item.steps
      : [
          'Verify firearm is completely unloaded and point in safe direction.',
          'Inspect receiver and mechanism for maintenance.',
        ]

  // Parse multi-image jika disimpan sebagai JSON array string atau array
  let imagesArray = []
  const rawImg = item.image_url || item.image
  if (Array.isArray(item.images) && item.images.length > 0) {
    imagesArray = item.images
  } else if (typeof rawImg === 'string' && rawImg.startsWith('[')) {
    try {
      const parsed = JSON.parse(rawImg)
      if (Array.isArray(parsed) && parsed.length > 0) imagesArray = parsed
    } catch {
      imagesArray = [rawImg]
    }
  } else if (rawImg) {
    imagesArray = [rawImg]
  } else {
    imagesArray = ['/guns/pistol.svg']
  }

  return {
    ...item,
    id: item.id,
    name: item.name || 'Hardware Piece',
    type: item.type || item.category || 'Hardware',
    category: item.type || item.category || 'Hardware',
    caliber: item.caliber || 'Standard',
    price: Number(item.price ?? item.cook_time ?? 0),
    description: item.description || '',
    image_url: imagesArray[0],
    image: imagesArray[0],
    images: imagesArray,
    ingredients: specsList,
    steps: stepsList,
  }
}

class GunService {
  async getGuns(params = {}) {
    const cacheKey = `guns_${JSON.stringify(params)}`
    const cached = getCachedQuery(cacheKey)
    if (cached) {
      return cached
    }

    if (IS_SUPABASE) {
      const queryParts = ['select=*']
      if (params.search) {
        queryParts.push(`name=ilike.*${encodeURIComponent(params.search)}*`)
      }
      if (params.category && params.category !== 'All') {
        queryParts.push(`type=eq.${encodeURIComponent(params.category)}`)
      }
      if (params.sort_by) {
        const order = params.order === 'desc' ? 'desc' : 'asc'
        queryParts.push(`order=${encodeURIComponent(params.sort_by)}.${order}`)
      } else {
        queryParts.push('order=created_at.desc')
      }
      if (params.limit) {
        queryParts.push(`limit=${params.limit}`)
      }

      const queryString = queryParts.join('&')
      const data = await apiClient.get(`/rest/v1/products?${queryString}`)
      const list = Array.isArray(data) ? data.map(normalizeProduct) : []

      const result = {
        success: true,
        data: list,
        pagination: {
          total: list.length,
          page: params.page || 1,
          limit: params.limit || 50,
        },
      }
      setCachedQuery(cacheKey, result)
      return result
    }

    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v != null),
    )
    const res = await apiClient.get('/api/v1/recipes', { params: clean })
    setCachedQuery(cacheKey, res)
    return res
  }

  async getGunById(id) {
    const cacheKey = `gun_${id}`
    const cached = getCachedQuery(cacheKey)
    if (cached) return cached

    if (IS_SUPABASE) {
      const data = await apiClient.get(`/rest/v1/products?id=eq.${id}&select=*`)
      if (Array.isArray(data) && data.length > 0) {
        const res = { success: true, data: normalizeProduct(data[0]) }
        setCachedQuery(cacheKey, res)
        return res
      }
      throw new Error('Hardware item not found.')
    }
    return apiClient.get(`/api/v1/recipes/${id}`)
  }

  async createGun(data) {
    invalidateGunCache()
    if (IS_SUPABASE) {
      const specsArray = Array.isArray(data.ingredients)
        ? data.ingredients.map((i) => `${i.name}: ${i.quantity}`)
        : Array.isArray(data.specs)
        ? data.specs
        : []

      // Simpan multi-image sebagai JSON string jika lebih dari 1 gambar
      const serializedImage =
        Array.isArray(data.images) && data.images.length > 1
          ? JSON.stringify(data.images)
          : data.images?.[0] || data.image_url || null

      const payload = {
        name: data.name,
        type: data.type || (data.category === 'minuman' ? 'Rifle' : 'Pistol'),
        caliber: data.caliber || '9mm',
        price: Number(data.price ?? data.cook_time ?? 0),
        description: data.description || '',
        specs: specsArray,
        image_url: serializedImage,
      }

      const res = await apiClient.post('/rest/v1/products', payload, {
        headers: { Prefer: 'return=representation' },
      })
      const created = Array.isArray(res) ? res[0] : res
      return { success: true, data: normalizeProduct(created) }
    }
    return apiClient.post('/api/v1/recipes', data)
  }

  async updateGun(id, data) {
    invalidateGunCache()
    if (IS_SUPABASE) {
      const specsArray = Array.isArray(data.ingredients)
        ? data.ingredients.map((i) => `${i.name}: ${i.quantity}`)
        : Array.isArray(data.specs)
        ? data.specs
        : undefined

      const serializedImage =
        Array.isArray(data.images) && data.images.length > 1
          ? JSON.stringify(data.images)
          : data.images?.[0] || data.image_url

      const payload = { updated_at: new Date().toISOString() }
      if (data.name !== undefined) payload.name = data.name
      if (data.type !== undefined) payload.type = data.type
      if (data.caliber !== undefined) payload.caliber = data.caliber
      if (data.price !== undefined || data.cook_time !== undefined) {
        payload.price = Number(data.price ?? data.cook_time ?? 0)
      }
      if (data.description !== undefined) payload.description = data.description
      if (specsArray !== undefined) payload.specs = specsArray
      if (serializedImage !== undefined) payload.image_url = serializedImage

      const res = await apiClient.patch(`/rest/v1/products?id=eq.${id}`, payload, {
        headers: { Prefer: 'return=representation' },
      })
      const updated = Array.isArray(res) ? res[0] : res
      return { success: true, data: normalizeProduct(updated) }
    }
    return apiClient.put(`/api/v1/recipes/${id}`, data)
  }

  async deleteGun(id) {
    invalidateGunCache()
    if (IS_SUPABASE) {
      await apiClient.delete(`/rest/v1/products?id=eq.${id}`)
      return { success: true }
    }
    return apiClient.delete(`/api/v1/recipes/${id}`)
  }
}

export default new GunService()