<script setup lang="ts">
import ProductoImagen from '@/components/producto/ProductoImagen.vue'
import { computed, ref } from 'vue'
import { Button, Dialog } from 'primevue'
import { useListaStore } from '@/stores/lista'
import { useTiendaStore } from '@/stores/tienda'
import { bs } from '@/helpers'

const lista = useListaStore()
const tiendaStore = useTiendaStore()
const nombre = ref('')

const dialogVisible = computed({
  get: () => lista.abierta,
  set: (value) => {
    lista.abierta = value
  },
})

const mensaje = computed(() => lista.mensaje(tiendaStore.tienda, nombre.value))
const whatsappUrl = computed(() => {
  const numero = (tiendaStore.tienda?.whatsapp ?? '').replace(/\D/g, '')
  return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(mensaje.value)}` : ''
})

async function copiar() {
  try {
    await navigator.clipboard.writeText(mensaje.value)
    alert('Lista copiada. Puede pegarla en un mensaje.')
  } catch {
    alert('No se pudo copiar automáticamente.')
  }
}

function vaciar() {
  lista.vaciar()
  lista.abierta = false
}
</script>

<template>
  <Dialog
    v-model:visible="dialogVisible"
    header="Mi lista de consulta"
    :style="{ width: '48rem', maxWidth: '95vw' }"
    modal
  >
    <div v-if="!lista.items.length" class="text-center text-muted py-4">
      <i class="bi bi-list-check fs-1 d-block mb-2"></i>
      Aún no agregó productos. Use el botón «Agregar a mi lista» en el catálogo.
    </div>

    <template v-else>
      <div class="table-responsive">
        <table class="table align-middle">
          <thead>
            <tr>
              <th>Producto</th>
              <th class="num">Precio</th>
              <th style="width: 130px">Cantidad</th>
              <th class="num">Subtotal</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="i in lista.items" :key="i.producto.id">
              <td>
                <div class="d-flex align-items-center gap-2">
                  <div v-if="i.producto.urlImagen" class="lista-thumb">
                    <ProductoImagen compacto :url="i.producto.urlImagen" :alt="i.producto.nombre" />
                  </div>
                  <div>
                    <div class="fw-semibold">{{ i.producto.nombre }}</div>
                    <small class="text-muted">
                      {{ i.producto.codigo
                      }}<span v-if="i.producto.marca"> · {{ i.producto.marca }}</span>
                    </small>
                  </div>
                </div>
              </td>
              <td class="num">{{ bs(i.producto.precioVenta) }}</td>
              <td>
                <div class="input-group input-group-sm">
                  <button
                    class="btn btn-outline-secondary"
                    aria-label="Disminuir"
                    @click="lista.cambiarCantidad(i.producto.id, i.cantidad - 1)"
                  >
                    <i class="bi bi-dash"></i>
                  </button>
                  <input
                    :value="i.cantidad"
                    type="number"
                    min="1"
                    max="99"
                    class="form-control text-center"
                    @change="
                      lista.cambiarCantidad(
                        i.producto.id,
                        Number(($event.target as HTMLInputElement).value),
                      )
                    "
                  />
                  <button
                    class="btn btn-outline-secondary"
                    aria-label="Aumentar"
                    @click="lista.cambiarCantidad(i.producto.id, i.cantidad + 1)"
                  >
                    <i class="bi bi-plus"></i>
                  </button>
                </div>
              </td>
              <td class="num fw-semibold">{{ bs(i.cantidad * i.producto.precioVenta) }}</td>
              <td>
                <button
                  class="btn btn-sm btn-outline-danger"
                  aria-label="Quitar"
                  @click="lista.quitar(i.producto.id)"
                >
                  <i class="bi bi-trash"></i>
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="fw-bold fs-5">
              <td colspan="3" class="num">Total estimado</td>
              <td class="num">{{ bs(lista.totalEstimado) }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div class="mb-3">
        <label class="form-label">Su nombre (opcional)</label>
        <input
          v-model="nombre"
          class="form-control"
          maxlength="80"
          placeholder="Para que la tienda sepa con quién hablar"
        />
      </div>

      <div class="alert alert-info py-2 small mb-0">
        <i class="bi bi-info-circle me-1"></i>
        Esta lista <strong>no reserva</strong> los productos ni es una compra. La tienda confirmará
        disponibilidad y precio final cuando la reciba.
      </div>

      <div class="flex items-center gap-2 mt-3">
        <Button label="Vaciar lista" severity="danger" text class="me-auto" @click="vaciar" />
        <Button label="Copiar" icon="pi pi-copy" severity="secondary" @click="copiar" />
        <a
          v-if="whatsappUrl"
          :href="whatsappUrl"
          target="_blank"
          rel="noopener"
          class="btn btn-success"
        >
          <i class="bi bi-whatsapp"></i> Enviar por WhatsApp
        </a>
      </div>
    </template>
  </Dialog>
</template>

<style scoped>
.lista-thumb {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  overflow: hidden;
  background: #f0f2f5;
  flex: 0 0 40px;
}
</style>
