import type { Cliente } from './cliente'
import type { DetalleVenta } from './detalle-venta'
import type { Pago } from './pago'
import type { Usuario } from './usuario'

export type EstadoDocumento = 'COMPLETADA' | 'ANULADA'

export interface Venta {
  id: number
  idCliente: number | null
  cliente?: Cliente | null
  idUsuario: number
  usuario?: Usuario
  fecha: string
  subtotal: number
  descuento: number
  total: number
  observacion: string | null
  estado: EstadoDocumento
  motivoAnulacion: string | null
  detalles?: DetalleVenta[]
  pagos?: Pago[]
}
