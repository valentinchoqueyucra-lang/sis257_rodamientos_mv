<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, InputGroup, InputGroupAddon, InputText, Paginator } from 'primevue'
import type { PageState } from 'primevue/paginator'
import EstadoBadge from '@/components/EstadoBadge.vue'
import EstadoFiltro from '@/components/EstadoFiltro.vue'
import { estadoParam, type FiltroEstado } from '@/helpers'
import type { Proveedor } from '@/models/proveedor'
import { errorMessage } from '@/helpers'

const ENDPOINT = 'proveedores'
const proveedores = ref<Proveedor[]>([])
const filtroEstado = ref<FiltroEstado>('todos')
const busqueda = ref<string>('')
const proveedorDelete = ref<Proveedor | null>(null)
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
    },
  })
  proveedores.value = response.data.data
  totalRegistros.value = response.data.total
}

function onPageChange(event: PageState) {
  paginaActual.value = event.page + 1 // PrimeVue empieza en índice 0
  limite.value = event.rows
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
    paginaActual.value = 1
    obtenerLista()
  }, 400)
})

async function cambiarEstado(proveedor: Proveedor) {
  try {
    await http.patch(`${ENDPOINT}/${proveedor.id}`, { estado: !proveedor.estado })
    await obtenerLista()
  } catch (error) {
    alert(errorMessage(error))
  }
}

function emitirEdicion(proveedor: Proveedor) {
  emit('edit', proveedor)
}

function mostrarEliminarConfirm(proveedor: Proveedor) {
  proveedorDelete.value = proveedor
  mostrarConfirmDialog.value = true
}

async function eliminar() {
  try {
    await http.delete(`${ENDPOINT}/${proveedorDelete.value?.id}`)
    if (proveedores.value.length === 1 && paginaActual.value > 1) {
      paginaActual.value--
    }
    await obtenerLista()
  } catch (error) {
    alert(errorMessage(error))
  }
  mostrarConfirmDialog.value = false
}

onMounted(() => {
  obtenerLista()
})
defineExpose({ obtenerLista })
</script>

<template>
  <div>
    <div class="d-flex flex-wrap gap-2 mb-3">
      <InputGroup class="flex-grow-1" style="min-width: 240px; width: auto">
        <InputGroupAddon><i class="pi pi-search"></i></InputGroupAddon>
        <InputText
          v-model="busqueda"
          type="text"
          placeholder="Buscar por empresa, NIT, teléfono o email"
        />
      </InputGroup>
      <EstadoFiltro v-model="filtroEstado" />
    </div>

    <div class="table-responsive">
      <table class="table table-hover align-middle">
        <thead>
          <tr>
            <th>Nro.</th>
            <th>Empresa</th>
            <th>NIT</th>
            <th>Teléfono</th>
            <th>Email</th>
            <th>Dirección</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(proveedor, index) in proveedores" :key="proveedor.id">
            <td>{{ (paginaActual - 1) * limite + index + 1 }}</td>
            <td>{{ proveedor.nombreEmpresa }}</td>
            <td>{{ proveedor.nit }}</td>
            <td>{{ proveedor.telefono }}</td>
            <td>{{ proveedor.email }}</td>
            <td>{{ proveedor.direccion }}</td>
            <td><EstadoBadge :estado="proveedor.estado" /></td>
            <td class="acciones">
              <Button
                :icon="proveedor.estado ? 'pi pi-ban' : 'pi pi-check-circle'"
                :aria-label="proveedor.estado ? 'Desactivar' : 'Activar'"
                :title="proveedor.estado ? 'Desactivar' : 'Activar'"
                text
                @click="cambiarEstado(proveedor)"
              />
              <Button
                icon="pi pi-pencil"
                aria-label="Editar"
                text
                @click="emitirEdicion(proveedor)"
              />
              <Button
                icon="pi pi-trash"
                aria-label="Eliminar"
                text
                @click="mostrarEliminarConfirm(proveedor)"
              />
            </td>
          </tr>
          <tr v-if="proveedores.length === 0">
            <td colspan="8">No se encontraron resultados</td>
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
.acciones > button,
.acciones a {
  width: 28px;
  margin-inline: 2px;
}
</style>
