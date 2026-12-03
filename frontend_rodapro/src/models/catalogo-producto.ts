export type Disponibilidad = 'DISPONIBLE' | 'POCO_STOCK' | 'AGOTADO'

export interface CatalogoProducto {
  id: number
  codigo: string
  nombre: string
  descripcion: string | null
  marca: string | null
  unidadMedida: string
  urlImagen: string | null
  precioVenta: number
  categoria: { id: number; nombre: string }
  disponibilidad: Disponibilidad
}
