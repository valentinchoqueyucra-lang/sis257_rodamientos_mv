export type TipoDocumento = 'CI' | 'NIT' | 'CARNET_EXTRANJERO' | 'PASAPORTE'

export interface Cliente {
  id: number
  estado: boolean
  nombre: string
  apellido: string | null
  tipoDocumento: TipoDocumento
  ciNit: string
  telefono: string | null
  direccion: string | null
}
