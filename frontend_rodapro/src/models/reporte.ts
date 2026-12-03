import type { MetodoPago } from './pago'

export interface ReporteResumen {
  ventasHoy: { total: number; cantidad: number }
  ventasMes: { total: number; cantidad: number }
  comprasMes: { total: number; cantidad: number }
  totalProductos: number
  stockBajo: number
  totalClientes: number
  ultimos7Dias: { fecha: string; total: number }[]
  topProductos: { nombre: string; cantidad: number; total: number }[]
  ventasPorMetodo: { metodoPago: MetodoPago; total: number }[]
}
