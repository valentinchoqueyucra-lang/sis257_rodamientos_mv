import type { Producto } from './producto'
import type { Usuario } from './usuario'

export type TipoMovimiento = 'ENTRADA' | 'SALIDA'
export type ReferenciaTipo =
  'VENTA' | 'COMPRA' | 'ANULACION_VENTA' | 'ANULACION_COMPRA' | 'AJUSTE' | 'STOCK_INICIAL'

export interface MovimientoInventario {
  id: number
  idProducto: number
  producto?: Producto
  idUsuario: number
  usuario?: Usuario
  fecha: string
  tipoMovimiento: TipoMovimiento
  cantidad: number
  referenciaTipo: ReferenciaTipo
  referenciaId: number | null
  stockAnterior: number
  stockResultante: number
  observacion: string | null
}
