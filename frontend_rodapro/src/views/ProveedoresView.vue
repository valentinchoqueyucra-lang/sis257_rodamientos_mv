<script setup lang="ts">
import ProveedorList from '@/components/proveedor/ProveedorList.vue'
import ProveedorSave from '@/components/proveedor/ProveedorSave.vue'
import { Button } from 'primevue'
import { computed, ref } from 'vue'

const mostrarDialog = ref<boolean>(false)
const proveedorListRef = ref<typeof ProveedorList | null>(null)
const proveedorEdit = ref<any>(null)
const puedeCrear = computed(() => true)

function handleCreate() {
  proveedorEdit.value = null
  mostrarDialog.value = true
}

function handleEdit(proveedor: any) {
  proveedorEdit.value = proveedor
  mostrarDialog.value = true
}

function handleSave() {
  proveedorListRef.value?.obtenerLista()
}

function handleCloseDialog() {
  mostrarDialog.value = false
}
</script>

<template>
  <div class="rp-card p-3">
    <div class="d-flex align-items-center justify-content-between mb-3">
      <h2 class="h4 m-0">Proveedores</h2>
      <Button v-if="puedeCrear" label="Crear Nuevo" icon="pi pi-plus" @click="handleCreate" />
    </div>
    <ProveedorList ref="proveedorListRef" @edit="handleEdit" />
    <ProveedorSave
      :mostrar="mostrarDialog"
      :proveedor="proveedorEdit"
      :modoEdicion="!!proveedorEdit"
      @guardar="handleSave"
      @close="handleCloseDialog"
    />
  </div>
</template>

<style scoped></style>
