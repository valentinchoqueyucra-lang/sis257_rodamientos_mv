<script setup lang="ts">
import { computed } from 'vue'
import { useListaStore } from '@/stores/lista'
import { useTiendaStore } from '@/stores/tienda'
import ListaModal from '@/components/ListaModal.vue'

const lista = useListaStore()
const tiendaStore = useTiendaStore()
const tienda = computed(() => tiendaStore.tienda)
const telefonoHref = computed(() => (tienda.value?.telefono ?? '').replace(/[^\d+]/g, ''))
</script>

<template>
  <footer class="rp-footer mt-5 py-4">
    <div class="container">
      <div class="row g-3">
        <div class="col-md-4">
          <div class="fw-bold text-white fs-5">{{ tienda?.nombre ?? 'RODAPRO' }}</div>
          <div>Repuestos mecánicos · Sucre, Bolivia</div>
        </div>
        <div class="col-md-4">
          <div v-if="tienda?.direccion">
            <i class="bi bi-geo-alt me-2"></i>{{ tienda.direccion }}
          </div>
          <div v-for="h in tienda?.horarios ?? []" :key="h">
            <i class="bi bi-clock me-2"></i>{{ h }}
          </div>
        </div>
        <div class="col-md-4">
          <div v-if="tienda?.telefono">
            <i class="bi bi-telephone me-2"></i
            ><a :href="`tel:${telefonoHref}`">{{ tienda.telefono }}</a>
          </div>
          <div v-if="tienda?.whatsapp">
            <i class="bi bi-whatsapp me-2"></i
            ><a
              :href="`https://wa.me/${tienda.whatsapp.replace(/\D/g, '')}`"
              target="_blank"
              rel="noopener"
              >Escribirnos por WhatsApp</a
            >
          </div>
        </div>
      </div>
      <hr class="border-secondary" />
      <small>
        Los precios están en bolivianos (Bs). La disponibilidad se confirma al momento de la
        consulta.
      </small>
    </div>
  </footer>

  <button v-if="lista.cantidadTotal" class="btn btn-primary rp-fab" @click="lista.abierta = true">
    <i class="bi bi-list-check"></i> Mi lista
    <span class="badge text-bg-light">{{ lista.cantidadTotal }}</span>
  </button>
  <ListaModal />
</template>

<style scoped></style>
