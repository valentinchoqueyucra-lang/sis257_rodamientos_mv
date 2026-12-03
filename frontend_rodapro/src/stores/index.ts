import { defineStore } from 'pinia'
import { getTokenFromLocalStorage, rutaInicial } from '@/helpers'
import http from '@/plugins/axios'
import router from '@/router'
import type { Rol } from '@/models/usuario'

const useAuthStore = defineStore('auth', {
  state: () => ({
    user: localStorage.getItem('user') || '',
    rol: (localStorage.getItem('rol') || '') as Rol | '',
    nombreCompleto: localStorage.getItem('nombreCompleto') || '',
    token: getTokenFromLocalStorage(),
    returnUrl: null as string | null,
  }),
  getters: {
    isAuthenticated: (state) => !!state.token,
  },
  actions: {
    async login(usuario: string, clave: string) {
      await http.post('auth/login', { usuario, clave }).then((response) => {
        this.user = response.data.usuario
        this.rol = response.data.rol
        this.nombreCompleto = response.data.nombreCompleto
        this.token = response.data.access_token

        localStorage.setItem('user', this.user || '')
        localStorage.setItem('rol', this.rol || '')
        localStorage.setItem('nombreCompleto', this.nombreCompleto || '')
        localStorage.setItem('token', this.token || '')

        router.push(this.returnUrl || rutaInicial(this.rol))
      })
    },
    logout() {
      // Solo se limpian las claves de sesión (la "Mi lista" del catálogo se conserva).
      ;['user', 'rol', 'nombreCompleto', 'token'].forEach((k) => localStorage.removeItem(k))
      this.$reset()
      router.push('/login')
    },
  },
})

export { useAuthStore }
