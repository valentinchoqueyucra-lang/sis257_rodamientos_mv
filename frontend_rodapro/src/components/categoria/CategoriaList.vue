<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, InputGroup, InputGroupAddon, InputText } from 'primevue'
import EstadoBadge from '@/components/EstadoBadge.vue'
import EstadoFiltro from '@/components/EstadoFiltro.vue'
import { puedeEscribirCatalogo, errorMessage, estadoParam, type FiltroEstado } from '@/helpers'
import type { Categoria } from '@/models/categoria'
import { useAuthStore } from '@/stores/index'

const ENDPOINT = 'categorias'
const auth = useAuthStore()
const puedeEscribir = computed(() => puedeEscribirCatalogo(auth.rol))
const categorias = ref<Categoria[]>([])
const filtroEstado = ref<FiltroEstado>('todos')
const busqueda = ref<string>('')
const categoriaDelete = ref<Categoria | null>(null)
const mostrarConfirmDialog = ref<boolean>(false)
const emit = defineEmits(['edit'])

// La API devuelve todas las categorías (sin paginar): se filtra en el cliente
const filtradas = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const estado = estadoParam(filtroEstado.value)
  return categorias.value.filter(
    (c) =>
      (estado === undefined || c.estado === estado) &&
      (!q || `${c.nombre} ${c.descripcion ?? ''}`.toLowerCase().includes(q)),
  )
})

async function obtenerLista() {
  categorias.value = await http.get(ENDPOINT).then((res) => res.data)
}

async function cambiarEstado(categoria: Categoria) {
  try {
    await http.patch(`${ENDPOINT}/${categoria.id}`, { estado: !categoria.estado })
    await obtenerLista()
  } catch (error) {
    alert(errorMessage(error))
  }
}

function emitirEdicion(categoria: Categoria) {
  emit('edit', categoria)
}

function mostrarEliminarConfirm(categoria: Categoria) {
  categoriaDelete.value = categoria
  mostrarConfirmDialog.value = true
}

async function eliminar() {
  try {
    await http.delete(`${ENDPOINT}/${categoriaDelete.value?.id}`)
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
        <InputText v-model="busqueda" type="text" placeholder="Buscar por nombre o descripción" />
      </InputGroup>
      <EstadoFiltro v-model="filtroEstado" />
    </div>

    <table class="table table-hover align-middle">
      <thead>
        <tr>
          <th>Nro.</th>
          <th>Nombre</th>
          <th>Descripción</th>
          <th>Estado</th>
          <th v-if="puedeEscribir">Acciones</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(categoria, index) in filtradas" :key="categoria.id">
          <td>{{ index + 1 }}</td>
          <td>{{ categoria.nombre }}</td>
          <td>{{ categoria.descripcion }}</td>
          <td><EstadoBadge :estado="categoria.estado" /></td>
          <td v-if="puedeEscribir" class="acciones">
            <Button
              :icon="categoria.estado ? 'pi pi-ban' : 'pi pi-check-circle'"
              :aria-label="categoria.estado ? 'Desactivar' : 'Activar'"
              :title="categoria.estado ? 'Desactivar' : 'Activar'"
              text
              @click="cambiarEstado(categoria)"
            />
            <Button
              icon="pi pi-pencil"
              aria-label="Editar"
              text
              @click="emitirEdicion(categoria)"
            />
            <Button
              icon="pi pi-trash"
              aria-label="Eliminar"
              text
              @click="mostrarEliminarConfirm(categoria)"
            />
          </td>
        </tr>
        <tr v-if="filtradas.length === 0">
          <td colspan="5">No se encontraron resultados</td>
        </tr>
      </tbody>
    </table>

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
