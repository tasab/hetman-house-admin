import { apiRequest } from './client'

export type QuickOrderStatus = 'NEW' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

export interface QuickOrderItem {
  id: number
  name: string
  price: string
  quantity: number
}

export interface QuickOrder {
  id: number
  number: string | null
  type: 'QUICK' | 'CHECKOUT'
  name: string | null
  email: string | null
  city: string | null
  warehouse: string | null
  total: string | null
  phone: string
  comment: string | null
  items: QuickOrderItem[]
  status: QuickOrderStatus
  createdAt: string
}

export function getQuickOrders(): Promise<QuickOrder[]> {
  return apiRequest<QuickOrder[]>('/api/admin/orders/quick')
}

export function updateQuickOrderStatus(id: number, status: QuickOrderStatus): Promise<QuickOrder> {
  return apiRequest<QuickOrder>(`/api/admin/orders/quick/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}
