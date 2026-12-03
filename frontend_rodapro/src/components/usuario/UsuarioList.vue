<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, InputGroup, InputGroupAddon, InputText, Paginator } from 'primevue'
import type { PageState } from 'primevue/paginator'
import EstadoBadge from '@/components/EstadoBadge.vue'
import EstadoFiltro from '@/components/EstadoFiltro.vue'
import { estadoParam, type FiltroEstado } from '@/helpers'
import type { Usuario } from '@/models/usuario'
import { errorMessage } from '@/helpers'

const ENDPOINT = 'usuarios'
const usuarios = ref<Usuario[]>([])
const filtroEstado = ref<FiltroEstado>('todos')
const busqueda = ref<string>('')
const usuarioDelete = ref<Usuario | null>(null)
const usuarioReset = ref<Usuario | null>(null)
const mostrarConfirmDialog = ref<boolean>(false)
const mostrarResetDialog = ref<boolean>(false)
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
  usuarios.value = response.data.data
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

async function cambiarEstado(usuario: Usuario) {
  try {
    await http.patch(`${ENDPOINT}/${usuario.id}`, { estado: !usuario.estado })
    await obtenerLista()
  } catch (error) {
    alert(errorMessage(error))
  }
}

function emitirEdicion(usuario: Usuario) {
  emit('edit', usuario)
}

function mostrarEliminarConfirm(usuario: Usuario) {
  usuarioDelete.value = usuario
  mostrarConfirmDialog.value = true
}

async function eliminar() {
  try {
    await http.delete(`${ENDPOINT}/${usuarioDelete.value?.id}`)
    if (usuarios.value.length === 1 && paginaActual.value > 1) {
      paginaActual.value--
    }
    await obtenerLista()
  } catch (error) {
    alert(errorMessage(error))
  }
  mostrarConfirmDialog.value = false
}

function mostrarResetConfirm(usuario: Usuario) {
  usuarioReset.value = usuario
  mostrarResetDialog.value = true
}

async function restablecerClave() {
  try {
    await http.post(`${ENDPOINT}/${usuarioReset.value?.id}/restablecer-clave`)
    alert('La clave se restableció a la clave por defecto.')
  } catch (error) {
    alert(errorMessage(error))
  }
  mostrarResetDialog.value = false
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
        <InputText v-model="busqueda" type="text" placeholder="Buscar por nombre o usuario" />
      </InputGroup>
      <EstadoFiltro v-model="filtroEstado" />
    </div>

    <div class="table-responsive">
      <table class="table table-hover align-middle">
        <thead>
          <tr>
            <th>Nro.</th>
            <th>Nombre completo</th>
            <th>Usuario</th>
            <th>Rol</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(usuario, index) in usuarios" :key="usuario.id">
            <td>{{ (paginaActual - 1) * limite + index + 1 }}</td>
            <td>{{ usuario.nombreCompleto }}</td>
            <td>{{ usuario.usuario }}</td>
            <td>
              <span class="badge text-bg-dark">{{ usuario.rol }}</span>
            </td>
            <td><EstadoBadge :estado="usuario.estado" /></td>
            <td class="acciones">
              <Button
                :icon="usuario.estado ? 'pi pi-ban' : 'pi pi-check-circle'"
                :aria-label="usuario.estado ? 'Desactivar' : 'Activar'"
                :title="usuario.estado ? 'Desactivar' : 'Activar'"
                text
                @click="cambiarEstado(usuario)"
              />
              <Button
                icon="pi pi-key"
                aria-label="Restablecer clave"
                title="Restablecer clave"
                text
                @click="mostrarResetConfirm(usuario)"
              />
              <Button
                icon="pi pi-pencil"
                aria-label="Editar"
                text
                @click="emitirEdicion(usuario)"
              />
              <Button
                icon="pi pi-trash"
                aria-label="Eliminar"
                text
                @click="mostrarEliminarConfirm(usuario)"
              />
            </td>
          </tr>
          <tr v-if="usuarios.length === 0">
            <td colspan="6">No se encontraron resultados</td>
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
    <Dialog
      v-model:visible="mostrarResetDialog"
      header="Restablecer clave"
      :style="{ width: '25rem' }"
    >
      <p>
        ¿Restablecer la clave de <b>{{ usuarioReset?.usuario }}</b> a la clave por defecto?
      </p>
      <div class="flex justify-end gap-2">
        <Button
          type="button"
          label="Cancelar"
          severity="secondary"
          @click="mostrarResetDialog = false"
        />
        <Button type="button" label="Restablecer" @click="restablecerClave" />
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
