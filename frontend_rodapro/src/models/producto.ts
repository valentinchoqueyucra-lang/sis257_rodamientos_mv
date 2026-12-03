import type { Categoria } from './categoria'

export interface Producto {
  id: number
  estado: boolean
  idCategoria: number
  categoria?: Categoria
  codigo: string
  nombre: string
  descripcion: string | null
  marca: string | null
  unidadMedida: string
  urlImagen?: string | null
  precioCompra: number
  precioVenta: number
  stock: number
  stockMinimo: number
}
