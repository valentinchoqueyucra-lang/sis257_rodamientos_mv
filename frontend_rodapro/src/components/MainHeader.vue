<script setup lang="ts">
import { onMounted } from 'vue'
import { useListaStore } from '@/stores/lista'
import { useTiendaStore } from '@/stores/tienda'
import { useAuthStore } from '@/stores/index'

const lista = useListaStore()
const tiendaStore = useTiendaStore()
const auth = useAuthStore()

onMounted(() => tiendaStore.cargar())
</script>

<template>
  <header class="rp-public-header">
    <div class="container d-flex align-items-center gap-2 py-2">
      <router-link to="/" class="brand">
        <i class="bi bi-gear-wide-connected"></i>{{ tiendaStore.tienda?.nombre ?? 'RODAPRO' }}
      </router-link>
      <nav class="lp-nav d-none d-md-flex ms-3" aria-label="Principal">
        <router-link to="/">Inicio</router-link>
        <router-link to="/catalogo">Catálogo</router-link>
        <router-link :to="{ path: '/', hash: '#nosotros' }" active-class="" exact-active-class="">
          Nosotros
        </router-link>
        <router-link :to="{ path: '/', hash: '#como-pedir' }" active-class="" exact-active-class="">
          Cómo pedir
        </router-link>
        <router-link :to="{ path: '/', hash: '#visitenos' }" active-class="" exact-active-class="">
          Visítenos
        </router-link>
      </nav>
      <div class="ms-auto d-flex gap-2">
        <button class="btn btn-primary position-relative" @click="lista.abierta = true">
          <i class="bi bi-list-check"></i> <span class="d-none d-sm-inline">Mi lista</span>
          <span v-if="lista.cantidadTotal" class="badge text-bg-light ms-1">{{
            lista.cantidadTotal
          }}</span>
        </button>
        <router-link :to="auth.isAuthenticated ? '/dashboard' : '/login'" class="btn btn-ghost">
          <i class="bi bi-person-lock"></i>
          <span class="d-none d-md-inline">
            {{ auth.isAuthenticated ? 'Ir al panel' : 'Acceso personal' }}
          </span>
        </router-link>
      </div>
    </div>
  </header>
</template>

<style scoped></style>
