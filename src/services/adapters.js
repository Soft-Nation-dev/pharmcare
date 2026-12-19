import { formatDistance, initialsFor, titleCase } from '../utils/format.js'

const tones = ['mint', 'blue', 'peach', 'yellow', 'lilac', 'coral']
const toneFor = (value = '') => tones[[...String(value)].reduce((sum, character) => sum + character.charCodeAt(0), 0) % tones.length]

export const toMedicine = (product = {}) => ({
  id: product._id || product.id || product.catalogueId,
  name: product.genericName || product.name || 'Unnamed medicine',
  brand: product.brandName || product.brand || 'Generic',
  strength: product.strength || '',
  form: titleCase(product.dosageForm || product.form || ''),
  category: titleCase(product.category || product.therapeuticCategory || product.prescriptionClass || ''),
  price: product.lowestPrice ?? product.price ?? product.cataloguePrice ?? null,
  highestPrice: product.highestPrice ?? null,
  stock: product.pharmacyCount ?? product.availableQuantity ?? 0,
  manufacturer: product.manufacturer || '',
  nafdacNumber: product.nafdacNumber || '',
  imageUrl: product.imagePath ? `${import.meta.env.BASE_URL}${String(product.imagePath).replace(/^\/+/, '')}` : product.imageUrl || '',
  image: (product.genericName || product.name || 'M')[0].toUpperCase(),
  color: toneFor(product._id || product.id || product.genericName),
  raw: product,
})

export const toPharmacy = (pharmacy = {}) => ({
  id: pharmacy._id || pharmacy.id,
  name: pharmacy.name || pharmacy.pharmacyName || 'Unnamed pharmacy',
  address: pharmacy.address || [pharmacy.lga, pharmacy.state].filter(Boolean).join(', '),
  state: pharmacy.state || '',
  lga: pharmacy.lga || '',
  distance: formatDistance(pharmacy.distanceKm),
  distanceKm: pharmacy.distanceKm,
  verified: pharmacy.verificationStatus === 'verified',
  verificationStatus: pharmacy.verificationStatus,
  phone: pharmacy.contactNumber || pharmacy.phone || '',
  email: pharmacy.email || '',
  initials: initialsFor(pharmacy.name || pharmacy.pharmacyName),
  color: toneFor(pharmacy._id || pharmacy.id || pharmacy.name),
  latitude: pharmacy.latitude,
  longitude: pharmacy.longitude,
  raw: pharmacy,
})
