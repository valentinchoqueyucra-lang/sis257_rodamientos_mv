<script setup lang="ts">
import { ref, watch } from 'vue'

// Muestra la imagen de un producto a partir de su URL; si no hay URL o falla la carga,
// se muestra un ícono de respaldo.
const props = defineProps<{
  url?: string | null
  alt?: string
  fit?: 'cover' | 'contain'
  compacto?: boolean
}>()
const fallo = ref<boolean>(false)
watch(
  () => props.url,
  () => (fallo.value = false),
)
</script>

<template>
  <img
    v-if="url && !fallo"
    :src="url"
    :alt="alt ?? 'Imagen del producto'"
    :style="{ objectFit: fit ?? 'contain' }"
    class="producto-img"
    loading="lazy"
    referrerpolicy="no-referrer"
    @error="fallo = true"
  />
  <div v-else class="producto-img-vacio" role="img" aria-label="Sin imagen">
    <i class="bi bi-gear-wide-connected" aria-hidden="true"></i>
    <span v-if="!compacto">RODAPRO</span>
  </div>
</template>

<style scoped>
.producto-img {
  width: 100%;
  height: 100%;
  display: block;
  padding: 4px;
  background: #fff;
}
.producto-img-vacio {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  color: #9aa4b0;
  background: linear-gradient(135deg, #f4f5f7, #e9ecf0);
}
.producto-img-vacio i {
  font-size: 1.6em;
}
.producto-img-vacio span {
  font-weight: 800;
  letter-spacing: 0.12em;
  font-size: 0.7em;
}
</style>
