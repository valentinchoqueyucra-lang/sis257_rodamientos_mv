<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, InputText, ToggleSwitch } from 'primevue'
import type { Proveedor } from '@/models/proveedor'

const ENDPOINT = 'proveedores'
const props = defineProps({
  mostrar: Boolean,
  proveedor: {
    type: Object as () => Proveedor,
    default: () => ({}) as Proveedor,
  },
  modoEdicion: Boolean,
})
// 'guardar' entrega el proveedor guardado (lo usa ProveedorSelector para elegirlo al crearlo)
const emit = defineEmits(['guardar', 'close'])
const proveedor = ref<Proveedor>({ ...props.proveedor })
watch(
  () => props.proveedor,
  (newVal) => {
    proveedor.value = { ...newVal }
  },
)

const dialogVisible = computed({
  get: () => props.mostrar,
  set: (value) => {
    if (!value) emit('close')
  },
})

watch(
  () => props.mostrar,
  (nuevoValor) => {
    if (nuevoValor) {
      // Sin id = alta (puede venir con datos precargados desde ProveedorSelector)
      proveedor.value = { ...props.proveedor }
    }
  },
)

async function handleSave() {
  try {
    const body = {
      estado: proveedor.value.estado !== false,
      nombreEmpresa: proveedor.value.nombreEmpresa,
      nit: proveedor.value.nit,
      telefono: proveedor.value.telefono || undefined,
      direccion: proveedor.value.direccion || undefined,
      email: proveedor.value.email || undefined,
    }
    let guardado: Proveedor
    if (props.modoEdicion) {
      guardado = await http.patch(`${ENDPOINT}/${proveedor.value.id}`, body).then((r) => r.data)
    } else {
      guardado = await http.post(ENDPOINT, body).then((r) => r.data)
    }
    emit('guardar', guardado)
    proveedor.value = {} as Proveedor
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
      :header="props.modoEdicion ? 'Editar proveedor' : 'Nuevo proveedor'"
      style="width: 28rem"
    >
      <div class="flex items-center gap-4 mb-4">
        <label for="nombreEmpresa" class="font-semibold w-4">Empresa</label>
        <InputText
          id="nombreEmpresa"
          v-model="proveedor.nombreEmpresa"
          class="flex-auto"
          autocomplete="off"
          autofocus
        />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="nit" class="font-semibold w-4">NIT</label>
        <InputText id="nit" v-model="proveedor.nit" class="flex-auto" autocomplete="off" />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="telefono" class="font-semibold w-4">Teléfono</label>
        <InputText
          id="telefono"
          v-model="proveedor.telefono"
          class="flex-auto"
          autocomplete="off"
        />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="email" class="font-semibold w-4">Email</label>
        <InputText id="email" v-model="proveedor.email" class="flex-auto" autocomplete="off" />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="direccion" class="font-semibold w-4">Dirección</label>
        <InputText
          id="direccion"
          v-model="proveedor.direccion"
          class="flex-auto"
          autocomplete="off"
        />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="estado" class="font-semibold w-4">Estado</label>
        <ToggleSwitch
          input-id="estado"
          :model-value="proveedor.estado !== false"
          @update:model-value="proveedor.estado = $event"
        />
        <span>{{ proveedor.estado === false ? 'Inactivo' : 'Activo' }}</span>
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
