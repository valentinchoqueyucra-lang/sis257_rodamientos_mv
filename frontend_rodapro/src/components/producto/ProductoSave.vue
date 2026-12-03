<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, InputNumber, InputText, Select, Textarea, ToggleSwitch } from 'primevue'
import type { Producto } from '@/models/producto'
import type { Categoria } from '@/models/categoria'
import ProductoImagen from '@/components/producto/ProductoImagen.vue'

const ENDPOINT = 'productos'
const props = defineProps({
  mostrar: Boolean,
  producto: {
    type: Object as () => Producto,
    default: () => ({}) as Producto,
  },
  modoEdicion: Boolean,
})
const emit = defineEmits(['guardar', 'close'])
const producto = ref<Producto>({ ...props.producto })
watch(
  () => props.producto,
  (newVal) => {
    producto.value = { ...newVal }
  },
)

const dialogVisible = computed({
  get: () => props.mostrar,
  set: (value) => {
    if (!value) emit('close')
  },
})

const categorias = ref<Categoria[]>([])
// Solo categorías activas (más la actual del producto, aunque esté inactiva)
const categoriasDisponibles = computed(() =>
  categorias.value.filter((c) => c.estado || c.id === producto.value.idCategoria),
)

async function obtenerCategorias() {
  categorias.value = await http.get('categorias').then((res) => res.data)
}

watch(
  () => props.mostrar,
  (nuevoValor) => {
    if (nuevoValor) {
      obtenerCategorias()
      producto.value = props.producto?.id
        ? { ...props.producto }
        : ({
            unidadMedida: 'Unidad',
            precioCompra: 0,
            precioVenta: 0,
            stock: 0,
            stockMinimo: 0,
          } as Producto)
    }
  },
)

async function handleSave() {
  try {
    const body = {
      estado: producto.value.estado !== false,
      idCategoria: producto.value.idCategoria,
      codigo: producto.value.codigo,
      nombre: producto.value.nombre,
      descripcion: producto.value.descripcion || undefined,
      marca: producto.value.marca || undefined,
      unidadMedida: producto.value.unidadMedida,
      urlImagen: producto.value.urlImagen?.trim() || undefined,
      precioCompra: Number(producto.value.precioCompra ?? 0),
      precioVenta: Number(producto.value.precioVenta ?? 0),
      stockMinimo: Number(producto.value.stockMinimo ?? 0),
    }
    if (props.modoEdicion) {
      // El stock solo se modifica con movimientos de inventario (ajuste)
      await http.patch(`${ENDPOINT}/${producto.value.id}`, body)
    } else {
      await http.post(ENDPOINT, { ...body, stock: Number(producto.value.stock ?? 0) })
    }
    emit('guardar')
    producto.value = {} as Producto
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
      style="width: 32rem"
    >
      <div class="flex items-center gap-4 mb-4">
        <label for="categoria" class="font-semibold w-4">Categoría</label>
        <Select
          id="categoria"
          v-model="producto.idCategoria"
          :options="categoriasDisponibles"
          optionLabel="nombre"
          optionValue="id"
          class="flex-auto"
          filter
          autofocus
        />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="codigo" class="font-semibold w-4">Código</label>
        <InputText id="codigo" v-model="producto.codigo" class="flex-auto" autocomplete="off" />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="nombre" class="font-semibold w-4">Nombre</label>
        <InputText id="nombre" v-model="producto.nombre" class="flex-auto" autocomplete="off" />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="marca" class="font-semibold w-4">Marca</label>
        <InputText id="marca" v-model="producto.marca" class="flex-auto" autocomplete="off" />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="unidad" class="font-semibold w-4">Unidad</label>
        <InputText
          id="unidad"
          v-model="producto.unidadMedida"
          class="flex-auto"
          autocomplete="off"
        />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="precioCompra" class="font-semibold w-4">Precio compra</label>
        <InputNumber
          input-id="precioCompra"
          v-model="producto.precioCompra"
          class="flex-auto"
          :min="0"
          :minFractionDigits="2"
          :maxFractionDigits="2"
        />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="precioVenta" class="font-semibold w-4">Precio venta</label>
        <InputNumber
          input-id="precioVenta"
          v-model="producto.precioVenta"
          class="flex-auto"
          :min="0"
          :minFractionDigits="2"
          :maxFractionDigits="2"
        />
      </div>
      <div v-if="!props.modoEdicion" class="flex items-center gap-4 mb-4">
        <label for="stock" class="font-semibold w-4">Stock inicial</label>
        <InputNumber input-id="stock" v-model="producto.stock" class="flex-auto" :min="0" />
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="stockMinimo" class="font-semibold w-4">Stock mínimo</label>
        <InputNumber
          input-id="stockMinimo"
          v-model="producto.stockMinimo"
          class="flex-auto"
          :min="0"
        />
      </div>
      <div class="flex items-center gap-4 mb-2">
        <label for="urlImagen" class="font-semibold w-4">URL de imagen</label>
        <InputText
          id="urlImagen"
          v-model="producto.urlImagen"
          class="flex-auto"
          placeholder="https://..."
          autocomplete="off"
        />
      </div>
      <div class="mb-4 text-center">
        <div class="preview-img mx-auto">
          <ProductoImagen :url="producto.urlImagen" :alt="producto.nombre" fit="contain" />
        </div>
      </div>
      <div class="flex items-center gap-4 mb-4">
        <label for="descripcion" class="font-semibold w-4">Descripción</label>
        <Textarea id="descripcion" v-model="producto.descripcion" class="flex-auto" rows="2" />
      </div>
      <p v-if="props.modoEdicion" class="small text-muted">
        Para corregir el stock use un ajuste en Inventario / Kardex.
      </p>
      <div class="flex items-center gap-4 mb-4">
        <label for="estado" class="font-semibold w-4">Estado</label>
        <ToggleSwitch
          input-id="estado"
          :model-value="producto.estado !== false"
          @update:model-value="producto.estado = $event"
        />
        <span>{{ producto.estado === false ? 'Inactivo' : 'Activo' }}</span>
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

<style scoped>
.preview-img {
  width: 140px;
  height: 140px;
  border: 1px dashed #b7c0cc;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #f6f8fa;
}
</style>
