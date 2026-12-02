<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import http from '@/plugins/axios'
import type { Cliente } from '@/models/cliente'
import { documentoCliente, nombreCliente } from '@/helpers'
import ClienteSave from '@/components/cliente/ClienteSave.vue'

/**
 * Cliente de una venta: buscar uno existente, registrar uno nuevo o dejarlo sin cliente (venta al paso).
 * Uso: <ClienteSelector v-model="cliente" />   (null = sin cliente)
 */
const modelo = defineModel<Cliente | null>({ default: null })

const clientes = ref<Cliente[]>([])
const consulta = ref<string>('')
const abierto = ref<boolean>(false)
const raiz = ref<HTMLElement | null>(null)
const mostrarNuevo = ref<boolean>(false)
const prefill = ref<Partial<Cliente>>({})

// Búsqueda en el servidor con debounce
async function buscar() {
  try {
    const response = await http.get('clientes', {
      params: { limit: 8, estado: true, search: consulta.value.trim() || undefined },
    })
    clientes.value = response.data.data
  } catch {
    clientes.value = []
  }
}
let timeout: ReturnType<typeof setTimeout>
watch(consulta, () => {
  clearTimeout(timeout)
  timeout = setTimeout(buscar, 400)
})

function elegir(c: Cliente | null) {
  modelo.value = c
  consulta.value = ''
  abierto.value = false
}

function elegirPrimero() {
  if (clientes.value.length) elegir(clientes.value[0] ?? null)
}

function abrirNuevo(texto = '') {
  abierto.value = false
  const t = texto.trim()
  // Solo números: lo más probable es un CI o NIT; si no, un nombre
  prefill.value = /^\d+$/.test(t) ? { ciNit: t } : t ? { nombre: t } : {}
  mostrarNuevo.value = true
}

function handleNuevoGuardado(cliente: Cliente) {
  elegir(cliente)
}

// Cerrar la lista al hacer clic fuera
function clicFuera(e: MouseEvent) {
  if (raiz.value && !raiz.value.contains(e.target as Node)) abierto.value = false
}
onMounted(() => {
  buscar()
  document.addEventListener('mousedown', clicFuera)
})
onBeforeUnmount(() => document.removeEventListener('mousedown', clicFuera))
</script>

<template>
  <div ref="raiz" class="position-relative" @keyup.esc="abierto = false">
    <div class="d-flex align-items-center justify-content-between mb-1">
      <label for="cliente-buscar" class="form-label small mb-0">
        Cliente <span class="text-muted">(opcional)</span>
      </label>
      <button type="button" class="btn btn-sm btn-soft py-0" @click="abrirNuevo()">
        <i class="bi bi-plus-lg"></i> Nuevo
      </button>
    </div>

    <!-- Cliente elegido -->
    <div v-if="modelo" class="sel-card">
      <div class="min-w-0">
        <div class="fw-semibold text-truncate">{{ nombreCliente(modelo) }}</div>
        <small class="text-muted">
          {{ documentoCliente(modelo)
          }}<template v-if="modelo.telefono"> · {{ modelo.telefono }}</template>
        </small>
      </div>
      <button
        type="button"
        class="btn btn-sm btn-link text-secondary"
        title="Volver a «Sin cliente»"
        aria-label="Quitar cliente"
        @click="elegir(null)"
      >
        <i class="bi bi-x-lg"></i>
      </button>
    </div>

    <!-- Buscador -->
    <div v-else class="position-relative">
      <input
        id="cliente-buscar"
        v-model="consulta"
        class="form-control form-control-sm"
        autocomplete="off"
        placeholder="Sin cliente (venta al paso)… escriba para buscar"
        role="combobox"
        :aria-expanded="abierto"
        @focus="abierto = true"
        @input="abierto = true"
        @keyup.enter.prevent="elegirPrimero"
      />
      <i class="bi bi-chevron-expand sel-caret" aria-hidden="true"></i>
    </div>

    <div v-if="abierto && !modelo" class="sel-dropdown" role="listbox">
      <button type="button" class="sel-option sel-option--muted" @click="elegir(null)">
        <i class="bi bi-person-dash me-2"></i>Sin cliente (venta al paso)
        <span class="badge text-bg-light ms-auto">Actual</span>
      </button>
      <button
        v-for="c in clientes"
        :key="c.id"
        type="button"
        class="sel-option"
        role="option"
        @click="elegir(c)"
      >
        <span class="min-w-0">
          <span class="d-block fw-semibold text-truncate">{{ nombreCliente(c) }}</span>
          <small class="text-muted">
            {{ documentoCliente(c) }}<template v-if="c.telefono"> · {{ c.telefono }}</template>
          </small>
        </span>
      </button>
      <div v-if="consulta.trim() && !clientes.length" class="px-3 py-2 small text-muted">
        No hay clientes con «{{ consulta.trim() }}».
      </div>
      <button type="button" class="sel-option sel-option--add" @click="abrirNuevo(consulta)">
        <i class="bi bi-person-plus me-2"></i
        >{{ consulta.trim() ? `Registrar «${consulta.trim()}»` : 'Registrar nuevo cliente' }}
      </button>
    </div>
  </div>

  <ClienteSave
    :mostrar="mostrarNuevo"
    :cliente="prefill as Cliente"
    :modoEdicion="false"
    @guardar="handleNuevoGuardado"
    @close="mostrarNuevo = false"
  />
</template>

<style scoped></style>
