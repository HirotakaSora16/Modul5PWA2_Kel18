// 1. Ganti state imageFile / imagePreview / uploadedImageUrl menjadi array:
const [imageFiles, setImageFiles] = useState([])
const [imagePreviews, setImagePreviews] = useState([])
const [uploadedImageUrls, setUploadedImageUrls] = useState([])

// 2. Handler pilih banyak file sekaligus:
const handleImageChange = (e) => {
  const files = Array.from(e.target.files || [])
  if (files.length === 0) return
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  const validFiles = files.filter((f) => f.size <= 5 * 1024 * 1024 && allowed.includes(f.type))
  if (validFiles.length === 0) {
    setError('Allowed formats: .jpg, .jpeg, .png, .webp (max 5MB per file)')
    return
  }
  setImageFiles((prev) => [...prev, ...validFiles])
  setImagePreviews((prev) => [...prev, ...validFiles.map((f) => URL.createObjectURL(f))])
  setError('')
}

// 3. Upload seluruh gambar secara paralel dengan Promise.all:
const handleUploadImage = async () => {
  if (imageFiles.length === 0) {
    if (uploadedImageUrls.length > 0) {
      setCurrentStep('form')
      return
    }
    setError('Please select at least one image file.')
    return
  }
  try {
    setUploading(true)
    setError('')
    const results = await Promise.all(
      imageFiles.map((file) => uploadService.uploadImage(file)),
    )
    const urls = results.map((r, i) => r?.data?.url || imagePreviews[i])
    setUploadedImageUrls(urls)
    setCurrentStep('form')
  } catch {
    setUploadedImageUrls(imagePreviews)
    setCurrentStep('form')
  } finally {
    setUploading(false)
  }
}

// 4. Pada input file di JSX tambahkan atribut multiple:
// <input id="gun-image-input" type="file" multiple accept="image/jpeg,image/jpg,image/png,image/webp" onChange={handleImageChange} className="hidden-file-input" />

// 5. Pada payload handleSubmit sertakan array images:
// images: uploadedImageUrls.length > 0 ? uploadedImageUrls : ['/guns/pistol.svg'],
// image_url: uploadedImageUrls[0] || '/guns/pistol.svg',