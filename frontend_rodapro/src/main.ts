import { createApp } from 'vue'
import { createPinia } from 'pinia'

import PrimeVue from 'primevue/config'
import Aura from '@primevue/themes/aura'
import { definePreset } from '@primevue/themes'
import 'primeicons/primeicons.css'
import 'primeflex/primeflex.min.css'

import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import 'bootstrap'

import './assets/css/panel.css'
import './assets/css/landing.css'

import App from './App.vue'
import router from './router'
import { Mask } from 'primevue'

// Aura con el naranja de RODAPRO como color primario
const RodaproAura = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#fff4ec',
      100: '#fde3d0',
      200: '#fbc6a1',
      300: '#f6a06a',
      400: '#f07a38',
      500: '#e8590c',
      600: '#c44a08',
      700: '#a53d06',
      800: '#7c2d12',
      900: '#5f230e',
      950: '#3b1508',
    },
  },
})

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(PrimeVue, {
  license: import.meta.env.VITE_PRIMEUI_LICENSE,
  theme: {
    preset: RodaproAura,
    options: {
      prefix: 'p',
      darkModeSelector: '.app-dark', // el diseño es claro: no seguir el modo oscuro del sistema
      cssLayer: false,
    },
  },
})
app.directive('mask', Mask)

app.mount('#app')
