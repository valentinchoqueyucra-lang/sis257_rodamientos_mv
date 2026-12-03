<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, InputNumber, Select, Textarea } from 'primevue'
import type { Producto } from '@/models/producto'

const ENDPOINT = 'movimientos-inventario'
const props = defineProps({
  mostrar: Boolean,
})
const emit = defineEmits(['guardar', 'close'])

const dialogVisible = computed({
  get: () => props.mostrar,
  set: (value) => {
    if (!value) emit('close')
  },
})

const productos = ref<Producto[]>([])
const idProducto = ref<number | null>(null)
const tipoMovimiento = ref<string>('ENTRADA')
const cantidad = ref<number>(1)
const observacion = ref<string>('')
const tipos = [
  { value: 'ENTRADA', label: 'Entrada (suma stock)' },
  { value: 'SALIDA', label: 'Salida (resta stock)' },
]

const productoSel = computed(() => productos.value.find((p) => p.id === idProducto.value))
const stockResultante = computed(() => {
  if (!productoSel.value) return null
  const c = Number(cantidad.value || 0)
  return productoSel.value.stock + (tipoMovimiento.value === 'ENTRADA' ? c : -c)
})

// Búsqueda de productos en el servidor mientras se escribe en el filtro del Select
let timeout: ReturnType<typeof setTimeout>
async function buscarProductos(texto = '') {
  const response = await http.get('productos', {
    params: { limit: 20, search: texto || undefined },
  })
  const lista: Producto[] = response.data.data
  const actual = productoSel.value
  productos.value = actual && !lista.some((p) => p.id === actual.id) ? [actual, ...lista] : lista
}
function onFilter(event: { value: string }) {
  clearTimeout(timeout)
  timeout = setTimeout(() => buscarProductos(event.value), 400)
}

watch(
  () => props.mostrar,
  (nuevoValor) => {
    if (nuevoValor) {
      idProducto.value = null
      tipoMovimiento.value = 'ENTRADA'
      cantidad.value = 1
      observacion.value = ''
      buscarProductos()
    }
  },
)

async function handleSave() {
  try {
    await http.post(`${ENDPOINT}/ajuste`, {
      idProducto: idProducto.value,
      tipoMovimiento: tipoMovimiento.value,
      cantidad: Number(cantidad.value),
      observacion: observacion.value.trim(),
    })
    emit('guardar')
    dialogVisible.value = false
  } catch (error: any) {
    const msg = error?.response?.data?.message
    alert(Array.isArray(msg) ? msg.join('\n') : msg)
  }
}
</script>

<template>
  <div class="card flex justify-center">
    <Dialog v-model:visible="dialogVisible" header="Ajuste de inventario" style="width: 30rem">
      <div class="flex items-center gap-4 mb-4">
        <label for="producto" class="font-semibold w-4">Producto</label>
        <Select
          id="producto"
          v-model="idProducto"
          :options="productos"
          optionValue="id"
          class="flex-auto"
          filter
          :filterFields="['codigo', 'nombre']"
          :optionLabel="'nombre'"
          placeholder="Buscar producto"
          @filter="onFilter"
        >
          <template #option="{ option }">{{ option.codigo }} · {{ option.nombre }}</template>
        </Select>
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="tipo" class="font-semibold w-4">Tipo</label>
        <Select
          id="tipo"
          v-model="tipoMovimiento"
          :options="tipos"
          optionLabel="label"
          optionValue="value"
          class="flex-auto"
        />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="cantidad" class="font-semibold w-4">Cantidad</label>
        <InputNumber input-id="cantidad" v-model="cantidad" class="flex-auto" :min="1" />
      </div>
      <p v-if="productoSel" class="small">
        Stock actual: <strong>{{ productoSel.stock }}</strong> → resultante:
        <strong :class="{ 'text-danger': (stockResultante ?? 0) < 0 }">{{
          stockResultante
        }}</strong>
      </p>
      <div class="flex items-center gap-4 mb-4">
        <label for="observacion" class="font-semibold w-4">Motivo</label>
        <Textarea
          id="observacion"
          v-model="observacion"
          class="flex-auto"
          rows="2"
          placeholder="Obligatorio: motivo del ajuste"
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
        <Button type="button" label="Registrar" icon="pi pi-save" @click="handleSave"></Button>
      </div>
    </Dialog>
  </div>
</template>

<style scoped></style>
