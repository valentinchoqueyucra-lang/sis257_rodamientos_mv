<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import http from '@/plugins/axios'
import { Button, Dialog, Textarea } from 'primevue'
import type { Venta } from '@/models/venta'
import { useAuthStore } from '@/stores/index'
import { bs, errorMessage, fechaHora, imprimirDocumento, nombreCliente } from '@/helpers'

const ENDPOINT = 'ventas'
const props = defineProps({
  mostrar: Boolean,
  idVenta: {
    type: Number,
    default: 0,
  },
})
const emit = defineEmits(['close', 'anulado'])
const auth = useAuthStore()
const puedeAnular = computed(() => auth.rol === 'ADMINISTRADOR')
const venta = ref<Venta | null>(null)
const mostrarAnular = ref<boolean>(false)
const motivo = ref<string>('')
const anulando = ref<boolean>(false)

const dialogVisible = computed({
  get: () => props.mostrar,
  set: (value) => {
    if (!value) emit('close')
  },
})

async function obtenerVenta() {
  try {
    venta.value = await http.get(`${ENDPOINT}/${props.idVenta}`).then((res) => res.data)
  } catch (error) {
    alert(errorMessage(error))
    emit('close')
  }
}

watch(
  () => props.mostrar,
  (nuevoValor) => {
    if (nuevoValor && props.idVenta) {
      venta.value = null
      obtenerVenta()
    }
  },
)

function abrirAnular() {
  motivo.value = ''
  mostrarAnular.value = true
}

async function anular() {
  if (motivo.value.trim().length < 3) {
    alert('Escriba el motivo de la anulación (mínimo 3 caracteres)')
    return
  }
  anulando.value = true
  try {
    await http.post(`${ENDPOINT}/${venta.value?.id}/anular`, { motivo: motivo.value.trim() })
    mostrarAnular.value = false
    emit('anulado')
    emit('close')
  } catch (error) {
    alert(errorMessage(error))
  } finally {
    anulando.value = false
  }
}
</script>

<template>
  <div>
    <Dialog
      v-model:visible="dialogVisible"
      :header="`Venta #${venta?.id ?? ''}`"
      :style="{ width: '46rem', maxWidth: '95vw' }"
    >
      <template v-if="venta">
        <div class="row g-2 mb-3">
          <div class="col-sm-6">
            <span class="text-muted">Fecha:</span> {{ fechaHora(venta.fecha) }}
          </div>
          <div class="col-sm-6">
            <span class="text-muted">Cliente:</span> {{ nombreCliente(venta.cliente) }}
          </div>
          <div class="col-sm-6">
            <span class="text-muted">Registró:</span> {{ venta.usuario?.nombreCompleto }}
          </div>
          <div class="col-sm-6">
            <span class="text-muted">Estado:</span>
            <span
              class="badge ms-1"
              :class="venta.estado === 'COMPLETADA' ? 'text-bg-success' : 'text-bg-danger'"
            >
              {{ venta.estado === 'COMPLETADA' ? 'Completada' : 'Anulada' }}
            </span>
          </div>
          <div v-if="venta.observacion" class="col-12">
            <span class="text-muted">Observación:</span> {{ venta.observacion }}
          </div>
          <div v-if="venta.estado === 'ANULADA'" class="col-12">
            <div class="alert alert-danger py-2 mb-0">
              <strong>Motivo de anulación:</strong> {{ venta.motivoAnulacion }}
            </div>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table table-sm align-middle">
            <thead>
              <tr>
                <th>Producto</th>
                <th class="num">Cant.</th>
                <th class="num">P. unit.</th>
                <th class="num">Desc.</th>
                <th class="num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in venta.detalles" :key="d.id">
                <td>{{ d.producto?.codigo }} · {{ d.producto?.nombre }}</td>
                <td class="num">{{ d.cantidad }}</td>
                <td class="num">{{ bs(d.precioUnitario) }}</td>
                <td class="num">{{ d.descuento > 0 ? bs(d.descuento) : '—' }}</td>
                <td class="num">{{ bs(d.subtotal) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td colspan="4" class="num">Subtotal</td>
                <td class="num">{{ bs(venta.subtotal) }}</td>
              </tr>
              <tr>
                <td colspan="4" class="num">Descuento</td>
                <td class="num">{{ bs(venta.descuento) }}</td>
              </tr>
              <tr class="fw-bold fs-5">
                <td colspan="4" class="num">TOTAL</td>
                <td class="num">{{ bs(venta.total) }}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div v-if="venta.pagos?.length">
          <div class="text-muted small mb-1">Pagos</div>
          <div v-for="p in venta.pagos" :key="p.id" class="d-flex gap-2 align-items-center">
            <span class="badge text-bg-secondary">{{ p.metodoPago }}</span>
            <span>{{ bs(p.monto) }}</span>
            <span v-if="p.referencia" class="text-muted">· Ref: {{ p.referencia }}</span>
            <span v-if="p.anulado" class="badge text-bg-danger">Anulado</span>
          </div>
        </div>
      </template>
      <p v-else>Cargando…</p>

      <div class="flex justify-end gap-2 mt-3">
        <Button
          type="button"
          label="Imprimir"
          icon="pi pi-print"
          severity="secondary"
          @click="imprimirDocumento('venta', venta)"
        />
        <Button
          v-if="puedeAnular && venta?.estado === 'COMPLETADA'"
          type="button"
          label="Anular"
          icon="pi pi-ban"
          severity="danger"
          @click="abrirAnular"
        />
        <Button type="button" label="Cerrar" @click="dialogVisible = false" />
      </div>
    </Dialog>

    <Dialog
      v-model:visible="mostrarAnular"
      :header="`Anular venta #${venta?.id ?? ''}`"
      :style="{ width: '26rem' }"
    >
      <div class="alert alert-warning py-2 small">
        Se revertirá el stock y se registrará un movimiento inverso en el inventario. Esta acción no
        se puede deshacer.
      </div>
      <label for="motivo" class="font-semibold mb-2 d-block">Motivo de la anulación</label>
      <Textarea id="motivo" v-model="motivo" rows="2" maxlength="255" class="w-100 mb-3" />
      <div class="flex justify-end gap-2">
        <Button type="button" label="Volver" severity="secondary" @click="mostrarAnular = false" />
        <Button
          type="button"
          label="Anular"
          severity="danger"
          :disabled="anulando"
          @click="anular"
        />
      </div>
    </Dialog>
  </div>
</template>

<style scoped></style>
