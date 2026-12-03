<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, Password } from 'primevue'
import { errorMessage } from '@/helpers'

const props = defineProps({
  mostrar: Boolean,
})
const emit = defineEmits(['close'])

const dialogVisible = computed({
  get: () => props.mostrar,
  set: (value) => {
    if (!value) emit('close')
  },
})

const claveActual = ref<string>('')
const claveNueva = ref<string>('')
const confirmar = ref<string>('')

watch(
  () => props.mostrar,
  (nuevoValor) => {
    if (nuevoValor) {
      claveActual.value = ''
      claveNueva.value = ''
      confirmar.value = ''
    }
  },
)

async function handleSave() {
  if (claveNueva.value !== confirmar.value) {
    alert('La confirmación no coincide')
    return
  }
  try {
    await http.post('auth/cambiar-clave', {
      claveActual: claveActual.value,
      claveNueva: claveNueva.value,
    })
    alert('Contraseña actualizada')
    dialogVisible.value = false
  } catch (error) {
    alert(errorMessage(error))
  }
}
</script>

<template>
  <div class="card flex justify-center">
    <Dialog v-model:visible="dialogVisible" header="Cambiar contraseña" style="width: 26rem">
      <div class="flex items-center gap-4 mb-4">
        <label for="claveActual" class="font-semibold w-5">Actual</label>
        <Password
          input-id="claveActual"
          v-model="claveActual"
          class="flex-auto"
          :feedback="false"
          toggleMask
          fluid
        />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="claveNueva" class="font-semibold w-5">Nueva</label>
        <Password input-id="claveNueva" v-model="claveNueva" class="flex-auto" toggleMask fluid />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="confirmar" class="font-semibold w-5">Confirmar</label>
        <Password
          input-id="confirmar"
          v-model="confirmar"
          class="flex-auto"
          :feedback="false"
          toggleMask
          fluid
        />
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
