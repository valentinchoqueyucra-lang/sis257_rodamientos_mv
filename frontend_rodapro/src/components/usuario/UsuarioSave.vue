<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, InputText, Select, ToggleSwitch } from 'primevue'
import type { Usuario } from '@/models/usuario'

const ENDPOINT = 'usuarios'
const props = defineProps({
  mostrar: Boolean,
  usuario: {
    type: Object as () => Usuario,
    default: () => ({}) as Usuario,
  },
  modoEdicion: Boolean,
})
const emit = defineEmits(['guardar', 'close'])
const usuario = ref<Usuario>({ ...props.usuario })
watch(
  () => props.usuario,
  (newVal) => {
    usuario.value = { ...newVal }
  },
)

const dialogVisible = computed({
  get: () => props.mostrar,
  set: (value) => {
    if (!value) emit('close')
  },
})

const roles = [
  { value: 'ADMINISTRADOR', label: 'Administrador' },
  { value: 'VENDEDOR', label: 'Vendedor' },
  { value: 'ALMACENERO', label: 'Almacenero' },
]

watch(
  () => props.mostrar,
  (nuevoValor) => {
    if (nuevoValor) {
      usuario.value = props.usuario?.id ? { ...props.usuario } : ({ rol: 'VENDEDOR' } as Usuario)
    }
  },
)

async function handleSave() {
  try {
    const body = {
      estado: usuario.value.estado !== false,
      nombreCompleto: usuario.value.nombreCompleto,
      usuario: usuario.value.usuario,
      rol: usuario.value.rol,
    }
    if (props.modoEdicion) {
      await http.patch(`${ENDPOINT}/${usuario.value.id}`, body)
    } else {
      await http.post(ENDPOINT, body)
    }
    emit('guardar')
    usuario.value = {} as Usuario
    dialogVisible.value = false
  } catch (error: any) {
    const msg = error?.response?.data?.message
    alert(Array.isArray(msg) ? msg.join('\n') : msg)
  }
}
</script>

<template>
  <div class="card flex justify-center">
    <Dialog
      v-model:visible="dialogVisible"
      :header="props.modoEdicion ? 'Editar' : 'Crear'"
      style="width: 28rem"
    >
      <div class="flex items-center gap-4 mb-4">
        <label for="nombreCompleto" class="font-semibold w-4">Nombre</label>
        <InputText
          id="nombreCompleto"
          v-model="usuario.nombreCompleto"
          class="flex-auto"
          autocomplete="off"
          autofocus
        />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="usuario" class="font-semibold w-4">Usuario</label>
        <InputText id="usuario" v-model="usuario.usuario" class="flex-auto" autocomplete="off" />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="rol" class="font-semibold w-4">Rol</label>
        <Select
          id="rol"
          v-model="usuario.rol"
          :options="roles"
          optionLabel="label"
          optionValue="value"
          class="flex-auto"
        />
      </div>
      <p v-if="!props.modoEdicion" class="small text-muted">
        El usuario nuevo recibe la clave por defecto y puede cambiarla desde su sesión.
      </p>
      <div class="flex items-center gap-4 mb-4">
        <label for="estado" class="font-semibold w-4">Estado</label>
        <ToggleSwitch
          input-id="estado"
          :model-value="usuario.estado !== false"
          @update:model-value="usuario.estado = $event"
        />
        <span>{{ usuario.estado === false ? 'Inactivo' : 'Activo' }}</span>
      </div>
      <div class="flex justify-end gap-2">
        <Button
          type="button"
          label="Cancelar"
          icon="pi pi-times"
          severity="secondary"
          @click="dialogVisible = false"
        ></Button>
        <Button type="button" label="Guardar" icon="pi pi-save" @click="handleSave"></Button>
      </div>
    </Dialog>
  </div>
</template>

<style scoped></style>
