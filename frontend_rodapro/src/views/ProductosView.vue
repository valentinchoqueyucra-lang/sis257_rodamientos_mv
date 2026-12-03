<script setup lang="ts">
import ProductoList from '@/components/producto/ProductoList.vue'
import ProductoSave from '@/components/producto/ProductoSave.vue'
import { Button } from 'primevue'
import { computed, ref } from 'vue'
import { useAuthStore } from '@/stores/index'
import { puedeEscribirCatalogo } from '@/helpers'

const mostrarDialog = ref<boolean>(false)
const productoListRef = ref<typeof ProductoList | null>(null)
const productoEdit = ref<any>(null)
const auth = useAuthStore()
const puedeCrear = computed(() => puedeEscribirCatalogo(auth.rol))

function handleCreate() {
  productoEdit.value = null
  mostrarDialog.value = true
}

function handleEdit(producto: any) {
  productoEdit.value = producto
  mostrarDialog.value = true
}

function handleSave() {
  productoListRef.value?.obtenerLista()
}

function handleCloseDialog() {
  mostrarDialog.value = false
}
</script>

<template>
  <div class="rp-card p-3">
    <div class="d-flex align-items-center justify-content-between mb-3">
      <h2 class="h4 m-0">Productos</h2>
      <Button v-if="puedeCrear" label="Crear Nuevo" icon="pi pi-plus" @click="handleCreate" />
    </div>
    <ProductoList ref="productoListRef" @edit="handleEdit" />
    <ProductoSave
      :mostrar="mostrarDialog"
      :producto="productoEdit"
      :modoEdicion="!!productoEdit"
      @guardar="handleSave"
      @close="handleCloseDialog"
    />
  </div>
</template>

<style scoped></style>
