import type { DetalleCompra } from './detalle-compra'
import type { Pago } from './pago'
import type { Proveedor } from './proveedor'
import type { Usuario } from './usuario'
import type { EstadoDocumento } from './venta'

export interface Compra {
  id: number
  idProveedor: number
  proveedor?: Proveedor
  idUsuario: number
  usuario?: Usuario
  fecha: string
  subtotal: number
  descuento: number
  total: number
  observacion: string | null
  estado: EstadoDocumento
  motivoAnulacion: string | null
  detalles?: DetalleCompra[]
  pagos?: Pago[]
}
