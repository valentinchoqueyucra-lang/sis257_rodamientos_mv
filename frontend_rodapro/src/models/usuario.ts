export type Rol = 'ADMINISTRADOR' | 'VENDEDOR' | 'ALMACENERO'

export interface Usuario {
  id: number
  estado: boolean
  nombreCompleto: string
  usuario: string
  rol: Rol
  fechaCreacion: string
  fechaModificacion: string
  fechaEliminacion: string | null
}
