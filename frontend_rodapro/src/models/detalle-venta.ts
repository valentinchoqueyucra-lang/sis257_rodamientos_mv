import type { Producto } from './producto'

export interface DetalleVenta {
  id: number
  idVenta: number
  idProducto: number
  producto?: Producto
  cantidad: number
  precioUnitario: number
  descuento: number
  subtotal: number
}
