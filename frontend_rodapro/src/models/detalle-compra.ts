import type { Producto } from './producto'

export interface DetalleCompra {
  id: number
  idCompra: number
  idProducto: number
  producto?: Producto
  cantidad: number
  precioUnitario: number
  descuento: number
  subtotal: number
}
