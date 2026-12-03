<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Button } from 'primevue'
import MainHeader from './components/MainHeader.vue'
import MainFooter from './components/MainFooter.vue'
import MainSidebar from './components/MainSidebar.vue'
import CambiarClave from './components/usuario/CambiarClave.vue'
import { useAuthStore } from '@/stores/index'

const route = useRoute()
const auth = useAuthStore()

// Zona pública (landing + catálogo), login a pantalla completa y panel interno
const esPublica = computed(() => route.path === '/' || route.path === '/catalogo')
const esLogin = computed(() => route.path === '/login')

const menuAbierto = ref<boolean>(false)
// Barra lateral contraída (solo íconos); se recuerda entre sesiones
const CLAVE_COLAPSO = 'rodapro.sidebar.colapsado'
function leerColapso(): boolean {
  try {
    return localStorage.getItem(CLAVE_COLAPSO) === '1'
  } catch {
    return false
  }
}
const colapsado = ref<boolean>(leerColapso())
function alternarColapso() {
  colapsado.value = !colapsado.value
  try {
    localStorage.setItem(CLAVE_COLAPSO, colapsado.value ? '1' : '0')
  } catch {
    /* sin almacenamiento: solo vale para esta sesión */
  }
}
const mostrarClave = ref<boolean>(false)
watch(
  () => route.path,
  () => (menuAbierto.value = false),
)

const ROLES: Record<string, string> = {
  ADMINISTRADOR: 'Administrador',
  VENDEDOR: 'Vendedor',
  ALMACENERO: 'Almacenero',
}
</script>

<template>
  <RouterView v-if="esLogin" />

  <div v-else-if="esPublica" class="rp-public">
    <MainHeader />
    <main class="flex-grow-1"><RouterView /></main>
    <MainFooter />
  </div>

  <div v-else class="rp-shell">
    <MainSidebar :abierto="menuAbierto" :colapsado="colapsado" @cerrar="menuAbierto = false" />
    <div class="rp-main">
      <header class="rp-topbar no-print">
        <button
          class="btn btn-light rp-sidebar-toggle"
          aria-label="Menú"
          @click="menuAbierto = true"
        >
          <i class="bi bi-list fs-5"></i>
        </button>
        <button
          class="btn btn-light rp-collapse-toggle"
          :aria-label="colapsado ? 'Expandir menú' : 'Contraer menú'"
          :aria-expanded="!colapsado"
          :title="colapsado ? 'Expandir menú' : 'Contraer menú'"
          @click="alternarColapso"
        >
          <i class="bi" :class="colapsado ? 'bi-layout-sidebar' : 'bi-layout-sidebar-inset'"></i>
        </button>
        <h1 class="rp-page-title">{{ route.meta.title }}</h1>
        <div class="ms-auto d-flex align-items-center gap-2">
          <div class="text-end d-none d-sm-block lh-sm">
            <div class="fw-semibold">{{ auth.nombreCompleto }}</div>
            <span v-if="auth.rol" class="badge text-bg-dark">{{ ROLES[auth.rol] }}</span>
          </div>
          <Button
            icon="pi pi-key"
            severity="secondary"
            outlined
            size="small"
            aria-label="Cambiar contraseña"
            title="Cambiar contraseña"
            @click="mostrarClave = true"
          />
          <Button
            icon="pi pi-sign-out"
            label="Salir"
            severity="danger"
            outlined
            size="small"
            @click="auth.logout()"
          />
        </div>
      </header>
      <main class="rp-content"><RouterView /></main>
    </div>
    <CambiarClave :mostrar="mostrarClave" @close="mostrarClave = false" />
  </div>
</template>

<style scoped></style>
