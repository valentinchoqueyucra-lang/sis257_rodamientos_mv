<script setup lang="ts">
import UsuarioList from '@/components/usuario/UsuarioList.vue'
import UsuarioSave from '@/components/usuario/UsuarioSave.vue'
import { Button } from 'primevue'
import { computed, ref } from 'vue'

const mostrarDialog = ref<boolean>(false)
const usuarioListRef = ref<typeof UsuarioList | null>(null)
const usuarioEdit = ref<any>(null)
const puedeCrear = computed(() => true)

function handleCreate() {
  usuarioEdit.value = null
  mostrarDialog.value = true
}

function handleEdit(usuario: any) {
  usuarioEdit.value = usuario
  mostrarDialog.value = true
}

function handleSave() {
  usuarioListRef.value?.obtenerLista()
}

function handleCloseDialog() {
  mostrarDialog.value = false
}
</script>

<template>
  <div class="rp-card p-3">
    <div class="d-flex align-items-center justify-content-between mb-3">
      <h2 class="h4 m-0">Usuarios</h2>
      <Button v-if="puedeCrear" label="Crear Nuevo" icon="pi pi-plus" @click="handleCreate" />
    </div>
    <UsuarioList ref="usuarioListRef" @edit="handleEdit" />
    <UsuarioSave
      :mostrar="mostrarDialog"
      :usuario="usuarioEdit"
      :modoEdicion="!!usuarioEdit"
      @guardar="handleSave"
      @close="handleCloseDialog"
    />
  </div>
</template>

<style scoped></style>
