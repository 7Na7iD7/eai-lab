export interface Payload {
  orderId: string
  customer: string
  amount: number
  region: string
  type: string
  items: { sku: string; qty: number }[]
  vip?: boolean
  bad?: boolean
  part?: number
  of?: number
}
