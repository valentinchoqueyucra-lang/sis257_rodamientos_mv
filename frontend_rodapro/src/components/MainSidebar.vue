<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/index'
import type { Rol } from '@/models/usuario'

interface MenuItem {
  to?: string
  label?: string
  icon?: string
  section?: string
  roles?: Rol[]
}

const props = defineProps({
  abierto: Boolean,
  colapsado: Boolean,
})
const emit = defineEmits(['cerrar'])

const auth = useAuthStore()
const route = useRoute()

const ADMIN: Rol = 'ADMINISTRADOR'
const VEND: Rol = 'VENDEDOR'
const ALM: Rol = 'ALMACENERO'

const menu: MenuItem[] = [
  { to: '/dashboard', label: 'Tablero', icon: 'bi-speedometer2', roles: [ADMIN] },
  { section: 'Ventas', roles: [ADMIN, VEND] },
  { to: '/punto-venta', label: 'Punto de venta', icon: 'bi-cart-plus', roles: [ADMIN, VEND] },
  { to: '/ventas', label: 'Historial de ventas', icon: 'bi-receipt', roles: [ADMIN, VEND] },
  { to: '/clientes', label: 'Clientes', icon: 'bi-people', roles: [ADMIN, VEND] },
  { to: '/pagos', label: 'Pagos', icon: 'bi-cash-coin', roles: [ADMIN, VEND] },
  { section: 'Abastecimiento', roles: [ADMIN, ALM] },
  { to: '/compras/nueva', label: 'Nueva compra', icon: 'bi-bag-plus', roles: [ADMIN, ALM] },
  { to: '/compras', label: 'Historial de compras', icon: 'bi-bag-check', roles: [ADMIN, ALM] },
  { to: '/proveedores', label: 'Proveedores', icon: 'bi-truck', roles: [ADMIN, ALM] },
  {
    to: '/movimientos-inventario',
    label: 'Inventario / Kardex',
    icon: 'bi-boxes',
    roles: [ADMIN, ALM],
  },
  { section: 'Catálogo' },
  { to: '/productos', label: 'Productos', icon: 'bi-gear-wide-connected' },
  { to: '/categorias', label: 'Categorías', icon: 'bi-tags' },
  { section: 'Administración', roles: [ADMIN] },
  { to: '/usuarios', label: 'Usuarios', icon: 'bi-person-badge', roles: [ADMIN] },
]
// Se ocultan las opciones (y sus secciones) que el rol no puede usar
const items = computed(() =>
  menu.filter((m) => !m.roles || (auth.rol && m.roles.includes(auth.rol as Rol))),
)

// Rutas "padre" que no deben resaltarse cuando se está en una subruta (p. ej. /compras/nueva)
const exactas = new Set(['/compras'])
const activo = (to: string): boolean =>
  exactas.has(to) ? route.path === to : route.path.startsWith(to)
</script>

<template>
  <div class="rp-backdrop no-print" :class="{ open: props.abierto }" @click="emit('cerrar')"></div>
  <aside class="rp-sidebar no-print" :class="{ open: props.abierto, colapsado: props.colapsado }">
    <div class="rp-brand">
      <i class="bi bi-gear-wide-connected"></i>
      <div class="rp-lbl">RODAPRO<small>Repuestos mecánicos · Sucre</small></div>
    </div>
    <nav class="rp-nav" @click="emit('cerrar')">
      <template v-for="(m, i) in items" :key="i">
        <div v-if="m.section" class="rp-section">
          <span class="rp-lbl">{{ m.section }}</span>
        </div>
        <router-link
          v-else-if="m.to"
          :to="m.to"
          :class="{ active: activo(m.to) }"
          :title="props.colapsado ? m.label : undefined"
        >
          <i class="bi" :class="m.icon"></i><span class="rp-lbl">{{ m.label }}</span>
        </router-link>
      </template>
    </nav>
  </aside>
</template>

<style scoped></style>
