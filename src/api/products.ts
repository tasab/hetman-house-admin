import { apiRequest, getToken } from './client'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

export interface ProductImage {
  id: number
  productId: number
  original: string
  thumb: string
  medium: string
  large: string
  order: number
}

export interface UploadedImageUrls {
  original: string
  thumb: string
  medium: string
  large: string
}

async function waitForLambda(url: string, retries = 15, delayMs = 2000): Promise<void> {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, { method: 'HEAD' })
      if (res.ok) return
    } catch {
      // мережева помилка — продовжуємо спроби
    }
    await new Promise((r) => setTimeout(r, delayMs))
  }
  throw new Error('Lambda не обробила фото вчасно. Спробуй ще раз.')
}

export async function uploadImage(file: File): Promise<UploadedImageUrls> {
  const token = getToken()
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch(`${API_URL}/api/admin/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })

  const data = await res.json()
  if (!res.ok) throw new Error((data as { error?: string }).error ?? 'Upload failed')

  const urls = data as UploadedImageUrls
  await waitForLambda(urls.medium)
  return urls
}

export interface Category {
  id: number
  name: string
  slug: string
}

export interface Product {
  id: number
  name: string
  slug: string
  description: string | null
  price: string
  imageUrl: string | null
  collection: string | null
  inStock: boolean
  stock: number
  categoryId: number
  category: Category
  images: ProductImage[]
  createdAt: string
}

export interface CreateProductDto {
  name: string
  description?: string
  price: number
  collection?: string
  inStock: boolean
  stock: number
  categoryId: number
  images?: UploadedImageUrls[]
}

export function getAdminProducts(): Promise<Product[]> {
  return apiRequest<Product[]>('/api/admin/products')
}

export function createProduct(data: CreateProductDto): Promise<Product> {
  return apiRequest<Product>('/api/admin/products', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function updateProduct(id: number, data: CreateProductDto): Promise<Product> {
  return apiRequest<Product>(`/api/admin/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export function deleteProduct(id: number): Promise<void> {
  return apiRequest<void>(`/api/admin/products/${id}`, { method: 'DELETE' })
}

export function deleteProductImage(productId: number, imageId: number): Promise<void> {
  return apiRequest<void>(`/api/admin/products/${productId}/images/${imageId}`, { method: 'DELETE' })
}

export function getCategories(): Promise<Category[]> {
  return apiRequest<Category[]>('/api/categories')
}
