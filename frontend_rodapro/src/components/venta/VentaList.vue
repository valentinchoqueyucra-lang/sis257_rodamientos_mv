<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, InputGroup, InputGroupAddon, InputText, Paginator, Select } from 'primevue'
import type { PageState } from 'primevue/paginator'
import type { Venta } from '@/models/venta'
import { bs, fechaHora, nombreCliente } from '@/helpers'

const ENDPOINT = 'ventas'
const ventas = ref<Venta[]>([])
const busqueda = ref<string>('')
const filtro = reactive({ desde: '', hasta: '', estado: '' })
const estados = [
  { value: '', label: 'Todas' },
  { value: 'COMPLETADA', label: 'Completadas' },
  { value: 'ANULADA', label: 'Anuladas' },
]
const emit = defineEmits(['ver'])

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
      estado: filtro.estado || undefined,
    },
  })
  ventas.value = response.data.data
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

const totalVigente = computed(() =>
  ventas.value.filter((v) => v.estado === 'COMPLETADA').reduce((s, v) => s + Number(v.total), 0),
)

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
        <InputText v-model="busqueda" type="text" placeholder="Buscar por N°, cliente o vendedor" />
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
        <label class="form-label small mb-1 d-block">Estado</label>
        <Select
          v-model="filtro.estado"
          :options="estados"
          optionLabel="label"
          optionValue="value"
          style="min-width: 150px"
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
            <th>Cliente</th>
            <th>Vendedor</th>
            <th>Pago</th>
            <th class="num">Descuento</th>
            <th class="num">Total</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="v in ventas" :key="v.id" :class="{ 'text-muted': v.estado === 'ANULADA' }">
            <td>#{{ v.id }}</td>
            <td>{{ fechaHora(v.fecha) }}</td>
            <td>{{ nombreCliente(v.cliente) }}</td>
            <td>{{ v.usuario?.nombreCompleto }}</td>
            <td>
              <span
                v-if="v.pagos?.[0]"
                class="badge text-bg-dark"
                :class="{ 'text-decoration-line-through': v.pagos[0].anulado }"
              >
                <i
                  class="bi me-1"
                  :class="v.pagos[0].metodoPago === 'QR' ? 'bi-qr-code' : 'bi-cash'"
                ></i
                >{{ v.pagos[0].metodoPago === 'QR' ? 'QR' : 'Efectivo' }}
              </span>
              <span v-else class="text-muted small">Sin pago</span>
            </td>
            <td class="num">{{ bs(v.descuento) }}</td>
            <td
              class="num fw-semibold"
              :class="{ 'text-decoration-line-through': v.estado === 'ANULADA' }"
            >
              {{ bs(v.total) }}
            </td>
            <td>
              <span
                class="badge"
                :class="v.estado === 'COMPLETADA' ? 'text-bg-success' : 'text-bg-danger'"
              >
                {{ v.estado === 'COMPLETADA' ? 'Completada' : 'Anulada' }}
              </span>
            </td>
            <td>
              <Button icon="pi pi-eye" aria-label="Ver" text @click="emit('ver', v)" />
            </td>
          </tr>
          <tr v-if="ventas.length === 0">
            <td colspan="9">No se encontraron resultados</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="small text-muted text-end">
      Total vigente en esta página: <strong class="text-dark">{{ bs(totalVigente) }}</strong>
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
