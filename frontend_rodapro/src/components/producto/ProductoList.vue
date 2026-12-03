<script setup lang="ts">
import ProductoImagen from '@/components/producto/ProductoImagen.vue'
import { computed, onMounted, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, InputGroup, InputGroupAddon, InputText, Paginator, Select } from 'primevue'
import type { PageState } from 'primevue/paginator'
import EstadoBadge from '@/components/EstadoBadge.vue'
import EstadoFiltro from '@/components/EstadoFiltro.vue'
import { errorMessage, estadoParam, type FiltroEstado } from '@/helpers'
import type { Producto } from '@/models/producto'
import type { Categoria } from '@/models/categoria'
import { useAuthStore } from '@/stores/index'
import { bs, puedeEscribirCatalogo } from '@/helpers'

const ENDPOINT = 'productos'
const auth = useAuthStore()
const puedeEscribir = computed(() => puedeEscribirCatalogo(auth.rol))
const productos = ref<Producto[]>([])
const filtroEstado = ref<FiltroEstado>('todos')
const categorias = ref<Categoria[]>([])
const idCategoria = ref<number | null>(null)
const busqueda = ref<string>('')
const productoDelete = ref<Producto | null>(null)
const mostrarConfirmDialog = ref<boolean>(false)
const emit = defineEmits(['edit'])

// Estados de paginación
const paginaActual = ref<number>(1)
const limite = ref<number>(10)
const totalRegistros = ref<number>(0)

async function obtenerLista() {
  const response = await http.get(ENDPOINT, {
    params: {
      page: paginaActual.value,
      limit: limite.value,
      search: busqueda.value.trim() || undefined,
      estado: estadoParam(filtroEstado.value),
      idCategoria: idCategoria.value || undefined,
    },
  })
  productos.value = response.data.data
  totalRegistros.value = response.data.total
}

async function obtenerCategorias() {
  categorias.value = await http.get('categorias').then((res) => res.data)
}

// Evento cuando el usuario cambia de página o de cantidad por página
function onPageChange(event: PageState) {
  paginaActual.value = event.page + 1 // PrimeVue empieza en índice 0
  limite.value = event.rows
  obtenerLista()
}

function cambiarCategoria() {
  paginaActual.value = 1
  obtenerLista()
}

watch(filtroEstado, () => {
  paginaActual.value = 1
  obtenerLista()
})

// Debounce manual para no saturar el backend mientras escribe
let searchTimeout: ReturnType<typeof setTimeout>
watch(busqueda, () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    paginaActual.value = 1 // Reiniciar a la página 1 al buscar
    obtenerLista()
  }, 400)
})

async function cambiarEstado(producto: Producto) {
  try {
    await http.patch(`${ENDPOINT}/${producto.id}`, { estado: !producto.estado })
    await obtenerLista()
  } catch (error) {
    alert(errorMessage(error))
  }
}

function emitirEdicion(producto: Producto) {
  emit('edit', producto)
}

function mostrarEliminarConfirm(producto: Producto) {
  productoDelete.value = producto
  mostrarConfirmDialog.value = true
}

async function eliminar() {
  try {
    await http.delete(`${ENDPOINT}/${productoDelete.value?.id}`)
    if (productos.value.length === 1 && paginaActual.value > 1) {
      paginaActual.value--
    }
    await obtenerLista()
  } catch (error) {
    alert(errorMessage(error))
  }
  mostrarConfirmDialog.value = false
}

onMounted(() => {
  obtenerCategorias()
  obtenerLista()
})
defineExpose({ obtenerLista })
</script>

<template>
  <div>
    <div class="d-flex flex-wrap gap-2 mb-3">
      <InputGroup class="flex-grow-1" style="min-width: 260px; width: auto">
        <InputGroupAddon><i class="pi pi-search"></i></InputGroupAddon>
        <InputText
          v-model="busqueda"
          type="text"
          placeholder="Buscar por código, nombre, marca o categoría"
        />
      </InputGroup>
      <EstadoFiltro v-model="filtroEstado" />
      <Select
        v-model="idCategoria"
        :options="categorias"
        optionLabel="nombre"
        optionValue="id"
        placeholder="Todas las categorías"
        showClear
        style="min-width: 220px"
        @change="cambiarCategoria"
      />
    </div>

    <div class="table-responsive">
      <table class="table table-hover align-middle">
        <thead>
          <tr>
            <th>Nro.</th>
            <th>Imagen</th>
            <th>Código</th>
            <th>Nombre</th>
            <th>Categoría</th>
            <th>Marca</th>
            <th>Unidad</th>
            <th v-if="puedeEscribir" class="num">P. compra</th>
            <th class="num">P. venta</th>
            <th class="num">Stock</th>
            <th>Estado</th>
            <th v-if="puedeEscribir">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(producto, index) in productos" :key="producto.id">
            <!-- Numeración continua según la página -->
            <td>{{ (paginaActual - 1) * limite + index + 1 }}</td>
            <td>
              <div class="mini-img">
                <ProductoImagen compacto :url="producto.urlImagen" :alt="producto.nombre" />
              </div>
            </td>
            <td>{{ producto.codigo }}</td>
            <td>{{ producto.nombre }}</td>
            <td>{{ producto.categoria?.nombre }}</td>
            <td>{{ producto.marca }}</td>
            <td>{{ producto.unidadMedida }}</td>
            <td v-if="puedeEscribir" class="num">{{ bs(producto.precioCompra) }}</td>
            <td class="num">{{ bs(producto.precioVenta) }}</td>
            <td class="num">
              <span
                class="badge"
                :class="producto.stock <= producto.stockMinimo ? 'text-bg-danger' : 'text-bg-light'"
              >
                {{ producto.stock }}
              </span>
            </td>
            <td><EstadoBadge :estado="producto.estado" /></td>
            <td v-if="puedeEscribir" class="acciones">
              <Button
                :icon="producto.estado ? 'pi pi-ban' : 'pi pi-check-circle'"
                :aria-label="producto.estado ? 'Desactivar' : 'Activar'"
                :title="producto.estado ? 'Desactivar' : 'Activar'"
                text
                @click="cambiarEstado(producto)"
              />
              <Button
                icon="pi pi-pencil"
                aria-label="Editar"
                text
                @click="emitirEdicion(producto)"
              />
              <Button
                icon="pi pi-trash"
                aria-label="Eliminar"
                text
                @click="mostrarEliminarConfirm(producto)"
              />
            </td>
          </tr>
          <tr v-if="productos.length === 0">
            <td colspan="12">No se encontraron resultados</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Componente Paginador de PrimeVue -->
    <Paginator
      :rows="limite"
      :totalRecords="totalRegistros"
      :rowsPerPageOptions="[10, 20, 50]"
      :first="(paginaActual - 1) * limite"
      @page="onPageChange"
      class="mt-3"
    />

    <Dialog
      v-model:visible="mostrarConfirmDialog"
      header="Confirmar Eliminación"
      :style="{ width: '25rem' }"
    >
      <p>¿Estás seguro de que deseas eliminar este registro?</p>
      <div class="flex justify-end gap-2">
        <Button
          type="button"
          label="Cancelar"
          severity="secondary"
          @click="mostrarConfirmDialog = false"
        />
        <Button type="button" label="Eliminar" @click="eliminar" />
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
.mini-img {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  overflow: hidden;
  background: #f0f2f5;
  display: flex;
  align-items: center;
  justify-content: center;
}
.acciones > button,
.acciones a {
  width: 28px;
  margin-inline: 2px;
}
</style>
