<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import http from '@/plugins/axios'
import type { Proveedor } from '@/models/proveedor'
import ProveedorSave from '@/components/proveedor/ProveedorSave.vue'

/**
 * Proveedor de una compra: buscar uno existente o registrar uno nuevo.
 * Uso: <ProveedorSelector v-model="proveedor" />   (null = aún sin elegir)
 */
const modelo = defineModel<Proveedor | null>({ default: null })

const proveedores = ref<Proveedor[]>([])
const consulta = ref<string>('')
const abierto = ref<boolean>(false)
const raiz = ref<HTMLElement | null>(null)
const buscador = ref<HTMLInputElement | null>(null)
const mostrarNuevo = ref<boolean>(false)
const prefill = ref<Partial<Proveedor>>({})

// Búsqueda en el servidor con debounce
async function buscar() {
  try {
    const response = await http.get('proveedores', {
      params: { limit: 8, estado: true, search: consulta.value.trim() || undefined },
    })
    proveedores.value = response.data.data
  } catch {
    proveedores.value = []
  }
}
let timeout: ReturnType<typeof setTimeout>
watch(consulta, () => {
  clearTimeout(timeout)
  timeout = setTimeout(buscar, 400)
})

function elegir(p: Proveedor | null) {
  modelo.value = p
  consulta.value = ''
  abierto.value = false
}

function elegirPrimero() {
  if (proveedores.value.length) elegir(proveedores.value[0] ?? null)
}

function abrirNuevo(texto = '') {
  abierto.value = false
  const t = texto.trim()
  prefill.value = /^\d+$/.test(t) ? { nit: t } : t ? { nombreEmpresa: t } : {}
  mostrarNuevo.value = true
}

function handleNuevoGuardado(proveedor: Proveedor) {
  elegir(proveedor)
}

/** Lo usa la pantalla padre para pedir el foco cuando falta elegir proveedor. */
defineExpose({
  enfocar: () => {
    abierto.value = true
    buscador.value?.focus()
  },
})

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
      <label for="proveedor-buscar" class="form-label small mb-0">
        Proveedor <span class="text-danger">*</span>
      </label>
      <button type="button" class="btn btn-sm btn-soft py-0" @click="abrirNuevo()">
        <i class="bi bi-plus-lg"></i> Nuevo
      </button>
    </div>

    <!-- Proveedor elegido -->
    <div v-if="modelo" class="sel-card">
      <div class="min-w-0">
        <div class="fw-semibold text-truncate">{{ modelo.nombreEmpresa }}</div>
        <small class="text-muted">
          NIT {{ modelo.nit }}<template v-if="modelo.telefono"> · {{ modelo.telefono }}</template>
        </small>
      </div>
      <button
        type="button"
        class="btn btn-sm btn-link text-secondary"
        title="Cambiar proveedor"
        aria-label="Quitar proveedor"
        @click="elegir(null)"
      >
        <i class="bi bi-x-lg"></i>
      </button>
    </div>

    <!-- Buscador -->
    <div v-else class="position-relative">
      <input
        id="proveedor-buscar"
        ref="buscador"
        v-model="consulta"
        class="form-control form-control-sm"
        autocomplete="off"
        placeholder="Buscar proveedor por nombre o NIT…"
        role="combobox"
        :aria-expanded="abierto"
        @focus="abierto = true"
        @input="abierto = true"
        @keyup.enter.prevent="elegirPrimero"
      />
      <i class="bi bi-chevron-expand sel-caret" aria-hidden="true"></i>
    </div>

    <div v-if="abierto && !modelo" class="sel-dropdown" role="listbox">
      <button
        v-for="p in proveedores"
        :key="p.id"
        type="button"
        class="sel-option"
        role="option"
        @click="elegir(p)"
      >
        <span class="min-w-0">
          <span class="d-block fw-semibold text-truncate">{{ p.nombreEmpresa }}</span>
          <small class="text-muted">
            NIT {{ p.nit }}<template v-if="p.telefono"> · {{ p.telefono }}</template>
          </small>
        </span>
      </button>
      <div v-if="!proveedores.length" class="px-3 py-2 small text-muted">
        {{
          consulta.trim()
            ? `No hay proveedores con «${consulta.trim()}».`
            : 'Aún no hay proveedores.'
        }}
      </div>
      <button type="button" class="sel-option sel-option--add" @click="abrirNuevo(consulta)">
        <i class="bi bi-truck me-2"></i
        >{{ consulta.trim() ? `Registrar «${consulta.trim()}»` : 'Registrar nuevo proveedor' }}
      </button>
    </div>
  </div>

  <ProveedorSave
    :mostrar="mostrarNuevo"
    :proveedor="prefill as Proveedor"
    :modoEdicion="false"
    @guardar="handleNuevoGuardado"
    @close="mostrarNuevo = false"
  />
</template>

<style scoped></style>
