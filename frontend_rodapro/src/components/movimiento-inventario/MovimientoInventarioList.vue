<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { InputGroup, InputGroupAddon, InputText, Paginator, Select } from 'primevue'
import type { PageState } from 'primevue/paginator'
import type { MovimientoInventario } from '@/models/movimiento-inventario'
import { fechaHora } from '@/helpers'

const ENDPOINT = 'movimientos-inventario'
const movimientos = ref<MovimientoInventario[]>([])
const busqueda = ref<string>('')
const filtro = reactive({ tipoMovimiento: '', desde: '', hasta: '' })
const tipos = [
  { value: '', label: 'Entradas y salidas' },
  { value: 'ENTRADA', label: 'Entradas' },
  { value: 'SALIDA', label: 'Salidas' },
]
const ETIQUETAS: Record<string, string> = {
  VENTA: 'Venta',
  COMPRA: 'Compra',
  ANULACION_VENTA: 'Anulación de venta',
  ANULACION_COMPRA: 'Anulación de compra',
  AJUSTE: 'Ajuste manual',
  STOCK_INICIAL: 'Stock inicial',
}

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
      tipoMovimiento: filtro.tipoMovimiento || undefined,
      desde: filtro.desde || undefined,
      hasta: filtro.hasta || undefined,
    },
  })
  movimientos.value = response.data.data
  totalRegistros.value = response.data.total
}

function onPageChange(event: PageState) {
  paginaActual.value = event.page + 1 // PrimeVue empieza en índice 0
  limite.value = event.rows
  obtenerLista()
}

function filtrar() {
  paginaActual.value = 1
  obtenerLista()
}

// Debounce manual para no saturar el backend mientras escribe
let searchTimeout: ReturnType<typeof setTimeout>
watch(busqueda, () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(filtrar, 400)
})

onMounted(() => {
  obtenerLista()
})
defineExpose({ obtenerLista })
</script>

<template>
  <div>
    <div class="d-flex flex-wrap gap-2 align-items-end mb-3">
      <InputGroup class="flex-grow-1" style="min-width: 260px; width: auto">
        <InputGroupAddon><i class="pi pi-search"></i></InputGroupAddon>
        <InputText
          v-model="busqueda"
          type="text"
          placeholder="Buscar por producto, código u observación"
        />
      </InputGroup>
      <div>
        <label class="form-label small mb-1 d-block">Tipo</label>
        <Select
          v-model="filtro.tipoMovimiento"
          :options="tipos"
          optionLabel="label"
          optionValue="value"
          style="min-width: 180px"
          @change="filtrar"
        />
      </div>
      <div>
        <label class="form-label small mb-1">Desde</label>
        <input v-model="filtro.desde" type="date" class="form-control" @change="filtrar" />
      </div>
      <div>
        <label class="form-label small mb-1">Hasta</label>
        <input v-model="filtro.hasta" type="date" class="form-control" @change="filtrar" />
      </div>
    </div>

    <div class="table-responsive">
      <table class="table table-hover align-middle">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Producto</th>
            <th>Tipo</th>
            <th>Origen</th>
            <th class="num">Cantidad</th>
            <th class="num">Stock ant.</th>
            <th class="num">Stock result.</th>
            <th>Usuario</th>
            <th>Observación</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="m in movimientos" :key="m.id">
            <td>{{ fechaHora(m.fecha) }}</td>
            <td>{{ m.producto?.codigo }} · {{ m.producto?.nombre }}</td>
            <td>
              <span
                class="badge"
                :class="m.tipoMovimiento === 'ENTRADA' ? 'text-bg-success' : 'text-bg-warning'"
              >
                {{ m.tipoMovimiento === 'ENTRADA' ? 'Entrada' : 'Salida' }}
              </span>
            </td>
            <td>
              {{ ETIQUETAS[m.referenciaTipo] ?? m.referenciaTipo }}
              <span v-if="m.referenciaId" class="text-muted">#{{ m.referenciaId }}</span>
            </td>
            <td class="num">{{ m.cantidad }}</td>
            <td class="num">{{ m.stockAnterior }}</td>
            <td class="num fw-semibold">{{ m.stockResultante }}</td>
            <td>{{ m.usuario?.usuario }}</td>
            <td>{{ m.observacion }}</td>
          </tr>
          <tr v-if="movimientos.length === 0">
            <td colspan="9">No se encontraron resultados</td>
          </tr>
        </tbody>
      </table>
    </div>

    <Paginator
      :rows="limite"
      :totalRecords="totalRegistros"
      :rowsPerPageOptions="[10, 20, 50]"
      :first="(paginaActual - 1) * limite"
      @page="onPageChange"
      class="mt-3"
    />
  </div>
</template>

<style scoped></style>
