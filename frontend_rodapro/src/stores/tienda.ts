import { defineStore } from 'pinia'
import http from '@/plugins/axios'
import type { Tienda } from '@/models/tienda'

/** Datos de contacto de la tienda (públicos; se piden una sola vez). */
const useTiendaStore = defineStore('tienda', {
  state: () => ({
    tienda: null as Tienda | null,
    cargando: false,
  }),
  actions: {
    async cargar() {
      if (this.tienda || this.cargando) return
      this.cargando = true
      try {
        this.tienda = await http.get('catalogo/tienda').then((res) => res.data)
      } catch {
        this.tienda = null
      } finally {
        this.cargando = false
      }
    },
  },
})

export { useTiendaStore }
