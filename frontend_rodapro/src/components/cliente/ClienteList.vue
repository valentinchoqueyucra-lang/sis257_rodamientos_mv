<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, InputGroup, InputGroupAddon, InputText, Paginator } from 'primevue'
import type { PageState } from 'primevue/paginator'
import EstadoBadge from '@/components/EstadoBadge.vue'
import EstadoFiltro from '@/components/EstadoFiltro.vue'
import { documentoCliente, errorMessage, estadoParam, type FiltroEstado } from '@/helpers'
import type { Cliente } from '@/models/cliente'

const ENDPOINT = 'clientes'
const clientes = ref<Cliente[]>([])
const filtroEstado = ref<FiltroEstado>('todos')
const busqueda = ref<string>('')
const clienteDelete = ref<Cliente | null>(null)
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
  clientes.value = response.data.data
  totalRegistros.value = response.data.total
}

// Evento cuando el usuario cambia de página o de cantidad por página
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
    paginaActual.value = 1 // Reiniciar a la página 1 al buscar
    obtenerLista()
  }, 400)
})

async function cambiarEstado(cliente: Cliente) {
  try {
    await http.patch(`${ENDPOINT}/${cliente.id}`, { estado: !cliente.estado })
    await obtenerLista()
  } catch (error) {
    alert(errorMessage(error))
  }
}

function emitirEdicion(cliente: Cliente) {
  emit('edit', cliente)
}

function mostrarEliminarConfirm(cliente: Cliente) {
  clienteDelete.value = cliente
  mostrarConfirmDialog.value = true
}

async function eliminar() {
  try {
    await http.delete(`${ENDPOINT}/${clienteDelete.value?.id}`)
    if (clientes.value.length === 1 && paginaActual.value > 1) {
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
          placeholder="Buscar por nombre, apellido, documento o teléfono"
        />
      </InputGroup>
      <EstadoFiltro v-model="filtroEstado" />
    </div>

    <div class="table-responsive">
      <table class="table table-hover align-middle">
        <thead>
          <tr>
            <th>Nro.</th>
            <th>Nombre</th>
            <th>Documento</th>
            <th>Teléfono</th>
            <th>Dirección</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(cliente, index) in clientes" :key="cliente.id">
            <td>{{ (paginaActual - 1) * limite + index + 1 }}</td>
            <td>{{ cliente.nombre }} {{ cliente.apellido }}</td>
            <td>{{ documentoCliente(cliente) }}</td>
            <td>{{ cliente.telefono }}</td>
            <td>{{ cliente.direccion }}</td>
            <td><EstadoBadge :estado="cliente.estado" /></td>
            <td class="acciones">
              <Button
                :icon="cliente.estado ? 'pi pi-ban' : 'pi pi-check-circle'"
                :aria-label="cliente.estado ? 'Desactivar' : 'Activar'"
                :title="cliente.estado ? 'Desactivar' : 'Activar'"
                text
                @click="cambiarEstado(cliente)"
              />
              <Button
                icon="pi pi-pencil"
                aria-label="Editar"
                text
                @click="emitirEdicion(cliente)"
              />
              <Button
                icon="pi pi-trash"
                aria-label="Eliminar"
                text
                @click="mostrarEliminarConfirm(cliente)"
              />
            </td>
          </tr>
          <tr v-if="clientes.length === 0">
            <td colspan="7">No se encontraron resultados</td>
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
