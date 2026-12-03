import type { Usuario } from './usuario'

export type MetodoPago = 'EFECTIVO' | 'QR'

export interface Pago {
  id: number
  idVenta: number | null
  idCompra: number | null
  idUsuario: number
  usuario?: Usuario
  fecha: string
  monto: number
  metodoPago: MetodoPago
  referencia: string | null
  anulado: boolean
}
