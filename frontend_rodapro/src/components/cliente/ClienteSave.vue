
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, InputText, Select, ToggleSwitch } from 'primevue'
import { isAxiosError } from 'axios'
import type { Cliente } from '@/models/cliente'
import { TIPOS_DOCUMENTO } from '@/helpers'

const ENDPOINT = 'clientes'

const props = defineProps({
  mostrar: Boolean,
  cliente: {
    type: Object as () => Cliente,
    default: () => ({}) as Cliente,
  },
  modoEdicion: Boolean,
})

const emit = defineEmits(['guardar', 'close'])

const cliente = ref<Cliente>({
  ...props.cliente,
})

// Actualizar los datos cuando cambia el cliente recibido
watch(
  () => props.cliente,
  (newVal) => {
    cliente.value = { ...newVal }
  },
)

// Control de visibilidad del diálogo
const dialogVisible = computed({
  get: () => props.mostrar,
  set: (value) => {
    if (!value) emit('close')
  },
})

// Placeholder según el tipo de documento
const placeholderDoc = computed(
  () =>
    TIPOS_DOCUMENTO.find(
      (t) => t.value === cliente.value.tipoDocumento,
    )?.placeholder ?? '',
)

// Preparar formulario al abrir
watch(
  () => props.mostrar,
  (nuevoValor) => {
    if (nuevoValor) {
      const clienteActual = props.cliente ?? ({} as Cliente)

      cliente.value = {
        ...clienteActual,
        tipoDocumento: clienteActual.tipoDocumento ?? 'CI',
      }
    }
  },
)

// Guardar cliente nuevo o editar uno existente
async function handleSave() {
  try {
    const body = {
      estado: cliente.value.estado !== false,
      nombre: cliente.value.nombre,
      apellido: cliente.value.apellido || undefined,
      tipoDocumento: cliente.value.tipoDocumento,
      ciNit: cliente.value.ciNit,
      telefono: cliente.value.telefono || undefined,
      direccion: cliente.value.direccion || undefined,
    }

    let guardado: Cliente

    if (props.modoEdicion) {
      guardado = await http
        .patch(`${ENDPOINT}/${cliente.value.id}`, body)
        .then((r) => r.data)
    } else {
      guardado = await http
        .post(ENDPOINT, body)
        .then((r) => r.data)
    }

    emit('guardar', guardado)

    cliente.value = {} as Cliente
    dialogVisible.value = false
  } catch (error: unknown) {
    if (isAxiosError<{ message?: string | string[] }>(error)) {
      const msg = error.response?.data?.message

      alert(
        Array.isArray(msg)
          ? msg.join('\n')
          : msg || 'Error al guardar el cliente',
      )
    } else {
      alert('Error inesperado al guardar el cliente')
    }
  }
}
</script>

<template>
  <div class="card flex justify-center">
    <Dialog
      v-model:visible="dialogVisible"
      :header="props.modoEdicion ? 'Editar cliente' : 'Nuevo cliente'"
      style="width: 28rem"
    >
      <div class="flex items-center gap-4 mb-4">
        <label for="nombre" class="font-semibold w-4">Nombre</label>
        <InputText
          id="nombre"
          v-model="cliente.nombre"
          class="flex-auto"
          autocomplete="off"
          autofocus
        />
      </div>

      <div class="flex items-center gap-4 mb-4">
        <label for="apellido" class="font-semibold w-4">Apellido</label>
        <InputText
          id="apellido"
          v-model="cliente.apellido"
          class="flex-auto"
          autocomplete="off"
        />
      </div>

      <div class="flex items-center gap-4 mb-4">
        <label for="tipoDocumento" class="font-semibold w-4">
          Tipo doc.
        </label>
        <Select
          id="tipoDocumento"
          v-model="cliente.tipoDocumento"
          :options="TIPOS_DOCUMENTO"
          optionLabel="label"
          optionValue="value"
          class="flex-auto"
        />
      </div>

      <div class="flex items-center gap-4 mb-4">
        <label for="ciNit" class="font-semibold w-4">Documento</label>
        <InputText
          id="ciNit"
          v-model="cliente.ciNit"
          class="flex-auto"
          autocomplete="off"
          :placeholder="placeholderDoc"
        />
      </div>

      <div class="flex items-center gap-4 mb-4">
        <label for="telefono" class="font-semibold w-4">Teléfono</label>
        <InputText
          id="telefono"
          v-model="cliente.telefono"
          class="flex-auto"
          autocomplete="off"
        />
      </div>

      <div class="flex items-center gap-4 mb-4">
        <label for="direccion" class="font-semibold w-4">Dirección</label>
        <InputText
          id="direccion"
          v-model="cliente.direccion"
          class="flex-auto"
          autocomplete="off"
        />
      </div>

      <div class="flex items-center gap-4 mb-4">
        <label for="estado" class="font-semibold w-4">Estado</label>
        <ToggleSwitch
          input-id="estado"
          :model-value="cliente.estado !== false"
          @update:model-value="cliente.estado = $event"
        />
        <span>
          {{ cliente.estado === false ? 'Inactivo' : 'Activo' }}
        </span>
      </div>

      <div class="flex justify-end gap-2">
        <Button
          type="button"
          label="Cancelar"
          icon="pi pi-times"
          severity="secondary"
          @click="dialogVisible = false"
        />

        <Button
          type="button"
          label="Guardar"
          icon="pi pi-save"
          @click="handleSave"
        />
      </div>
    </Dialog>
  </div>
</template>

<style scoped></style>
