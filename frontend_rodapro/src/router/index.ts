import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { useAuthStore } from '@/stores/index.ts'
import { getTokenFromLocalStorage, rutaInicial } from '@/helpers/index.ts'

const ADMIN = 'ADMINISTRADOR'
const VENDEDOR = 'VENDEDOR'
const ALMACENERO = 'ALMACENERO'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to) {
    if (to.hash) return { el: to.hash, behavior: 'smooth', top: 72 }
    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/catalogo',
      name: 'catalogo',
      component: () => import('../views/CatalogoView.vue'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('../views/DashboardView.vue'),
      meta: { title: 'Tablero', roles: [ADMIN] },
    },
    {
      path: '/punto-venta',
      name: 'punto-venta',
      component: () => import('../views/PuntoVentaView.vue'),
      meta: { title: 'Punto de venta', roles: [ADMIN, VENDEDOR] },
    },
    {
      path: '/ventas',
      name: 'ventas',
      component: () => import('../views/VentasView.vue'),
      meta: { title: 'Historial de ventas', roles: [ADMIN, VENDEDOR] },
    },
    {
      path: '/clientes',
      name: 'clientes',
      component: () => import('../views/ClientesView.vue'),
      meta: { title: 'Clientes', roles: [ADMIN, VENDEDOR] },
    },
    {
      path: '/pagos',
      name: 'pagos',
      component: () => import('../views/PagosView.vue'),
      meta: { title: 'Pagos', roles: [ADMIN, VENDEDOR] },
    },
    {
      path: '/compras/nueva',
      name: 'compras-nueva',
      component: () => import('../views/NuevaCompraView.vue'),
      meta: { title: 'Nueva compra', roles: [ADMIN, ALMACENERO] },
    },
    {
      path: '/compras',
      name: 'compras',
      component: () => import('../views/ComprasView.vue'),
      meta: { title: 'Historial de compras', roles: [ADMIN, ALMACENERO] },
    },
    {
      path: '/proveedores',
      name: 'proveedores',
      component: () => import('../views/ProveedoresView.vue'),
      meta: { title: 'Proveedores', roles: [ADMIN, ALMACENERO] },
    },
    {
      path: '/movimientos-inventario',
      name: 'movimientos-inventario',
      component: () => import('../views/MovimientosInventarioView.vue'),
      meta: { title: 'Inventario / Kardex', roles: [ADMIN, ALMACENERO] },
    },
    {
      path: '/productos',
      name: 'productos',
      component: () => import('../views/ProductosView.vue'),
      meta: { title: 'Productos' },
    },
    {
      path: '/categorias',
      name: 'categorias',
      component: () => import('../views/CategoriasView.vue'),
      meta: { title: 'Categorías' },
    },
    {
      path: '/usuarios',
      name: 'usuarios',
      component: () => import('../views/UsuariosView.vue'),
      meta: { title: 'Usuarios', roles: [ADMIN] },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

router.beforeEach(async (to) => {
  const publicPages = ['/', '/catalogo', '/login']
  const authRequired = !publicPages.includes(to.path)
  const authStore = useAuthStore()

  if (authRequired && !getTokenFromLocalStorage()) {
    if (authStore) authStore.logout()
    authStore.returnUrl = to.fullPath
    return '/login'
  }

  // Control por rol (meta.roles): si el rol no corresponde, se envía a su pantalla inicial.
  const roles = to.meta.roles as string[] | undefined
  if (authRequired && roles && !roles.includes(authStore.rol)) {
    return rutaInicial(authStore.rol)
  }
})

export default router