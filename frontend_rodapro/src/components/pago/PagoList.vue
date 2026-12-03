<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { InputGroup, InputGroupAddon, InputText, Paginator, Select } from 'primevue'
import type { PageState } from 'primevue/paginator'
import type { Pago } from '@/models/pago'
import { bs, fechaHora } from '@/helpers'

const ENDPOINT = 'pagos'
const pagos = ref<Pago[]>([])
const busqueda = ref<string>('')
const filtro = reactive({ desde: '', hasta: '', metodoPago: '' })
const metodos = [
  { value: '', label: 'Todos los métodos' },
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'QR', label: 'QR' },
]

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
      desde: filtro.desde || undefined,
      hasta: filtro.hasta || undefined,
      metodoPago: filtro.metodoPago || undefined,
    },
  })
  pagos.value = response.data.data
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

// Resumen de la página mostrada (solo pagos vigentes)
const vigentes = computed(() => pagos.value.filter((p) => !p.anulado))
const suma = (fn: (p: Pago) => boolean): number =>
  vigentes.value.filter(fn).reduce((s, p) => s + Number(p.monto), 0)
const cobrado = computed(() => suma((p) => p.idVenta !== null))
const pagado = computed(() => suma((p) => p.idCompra !== null))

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
        <InputText v-model="busqueda" type="text" placeholder="Buscar por referencia o usuario" />
      </InputGroup>
      <div>
        <label class="form-label small mb-1">Desde</label>
        <input v-model="filtro.desde" type="date" class="form-control" @change="filtrar" />
      </div>
      <div>
        <label class="form-label small mb-1">Hasta</label>
        <input v-model="filtro.hasta" type="date" class="form-control" @change="filtrar" />
      </div>
      <div>
        <label class="form-label small mb-1 d-block">Método</label>
        <Select
          v-model="filtro.metodoPago"
          :options="metodos"
          optionLabel="label"
          optionValue="value"
          style="min-width: 170px"
          @change="filtrar"
        />
      </div>
    </div>

    <div class="table-responsive">
      <table class="table table-hover align-middle">
        <thead>
          <tr>
            <th>N°</th>
            <th>Fecha</th>
            <th>Concepto</th>
            <th>Método</th>
            <th>Referencia</th>
            <th>Usuario</th>
            <th class="num">Monto</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in pagos" :key="p.id" :class="{ 'text-muted': p.anulado }">
            <td>#{{ p.id }}</td>
            <td>{{ fechaHora(p.fecha) }}</td>
            <td>
              {{ p.idVenta ? `Cobro de venta #${p.idVenta}` : `Pago de compra #${p.idCompra}` }}
            </td>
            <td>
              <span class="badge text-bg-secondary">{{ p.metodoPago }}</span>
            </td>
            <td>{{ p.referencia || '—' }}</td>
            <td>{{ p.usuario?.usuario }}</td>
            <td
              class="num fw-semibold"
              :class="[
                p.idCompra ? 'text-danger' : 'text-success',
                { 'text-decoration-line-through': p.anulado },
              ]"
            >
              {{ p.idCompra ? '−' : '+' }}{{ bs(p.monto) }}
            </td>
            <td>
              <span class="badge" :class="p.anulado ? 'text-bg-danger' : 'text-bg-success'">
                {{ p.anulado ? 'Anulado' : 'Vigente' }}
              </span>
            </td>
          </tr>
          <tr v-if="pagos.length === 0">
            <td colspan="8">No se encontraron resultados</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="small text-muted text-end">
      En esta página — cobrado: <strong class="text-dark">{{ bs(cobrado) }}</strong> · pagado:
      <strong class="text-dark">{{ bs(pagado) }}</strong>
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
