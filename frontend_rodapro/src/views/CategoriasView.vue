<script setup lang="ts">
import CategoriaList from '@/components/categoria/CategoriaList.vue'
import CategoriaSave from '@/components/categoria/CategoriaSave.vue'
import { Button } from 'primevue'
import { computed, ref } from 'vue'
import { useAuthStore } from '@/stores/index'
import { puedeEscribirCatalogo } from '@/helpers'

const mostrarDialog = ref<boolean>(false)
const categoriaListRef = ref<typeof CategoriaList | null>(null)
const categoriaEdit = ref<any>(null)
const auth = useAuthStore()
const puedeCrear = computed(() => puedeEscribirCatalogo(auth.rol))

function handleCreate() {
  categoriaEdit.value = null
  mostrarDialog.value = true
}

function handleEdit(categoria: any) {
  categoriaEdit.value = categoria
  mostrarDialog.value = true
}

function handleSave() {
  categoriaListRef.value?.obtenerLista()
}

function handleCloseDialog() {
  mostrarDialog.value = false
}
</script>

<template>
  <div class="rp-card p-3">
    <div class="d-flex align-items-center justify-content-between mb-3">
      <h2 class="h4 m-0">Categorías</h2>
      <Button v-if="puedeCrear" label="Crear Nuevo" icon="pi pi-plus" @click="handleCreate" />
    </div>
    <CategoriaList ref="categoriaListRef" @edit="handleEdit" />
    <CategoriaSave
      :mostrar="mostrarDialog"
      :categoria="categoriaEdit"
      :modoEdicion="!!categoriaEdit"
      @guardar="handleSave"
      @close="handleCloseDialog"
    />
  </div>
</template>

<style scoped></style>
