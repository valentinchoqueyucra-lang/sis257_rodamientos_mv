import type { Cliente, TipoDocumento } from '@/models/cliente'
import type { Compra } from '@/models/compra'
import type { Rol } from '@/models/usuario'
import type { Venta } from '@/models/venta'

function getTokenFromLocalStorage() {
  const tokenAuht = localStorage.getItem('token') || ''
  if (!tokenAuht) return null

  try {
    const jwtPayload = parseJwt(tokenAuht)
    const isExpired = jwtPayload.exp < Date.now() / 1000

    if (!isExpired) return tokenAuht
    else return null
  } catch {
    return null
  }
}

function parseJwt(token: string) {
  const base64Url = token.split('.')[1] ?? ''
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
  const jsonPayload = decodeURIComponent(
    window
      .atob(base64)
      .split('')
      .map(function (c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
      })
      .join(''),
  )

  return JSON.parse(jsonPayload)
}

/** Primera pantalla del panel según el rol. */
function rutaInicial(rol: string | null | undefined): string {
  if (rol === 'VENDEDOR') return '/punto-venta'
  if (rol === 'ALMACENERO') return '/compras/nueva'
  return '/dashboard'
}

/** ¿El rol puede escribir (crear/editar/eliminar) en catálogo? */
function puedeEscribirCatalogo(rol: Rol | string | null | undefined): boolean {
  return rol === 'ADMINISTRADOR' || rol === 'ALMACENERO'
}

// ---------- Formato ----------
const nf = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const TZ = 'America/La_Paz'

const num = (n: number | null | undefined): string => nf.format(Number(n ?? 0))
const bs = (n: number | null | undefined): string => `Bs ${nf.format(Number(n ?? 0))}`
const round2 = (n: number): number => Math.round((Number(n) + Number.EPSILON) * 100) / 100

const fechaHora = (d?: string | Date | null): string =>
  d
    ? new Date(d).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short', timeZone: TZ })
    : ''
const fecha = (d?: string | Date | null): string =>
  d ? new Date(d).toLocaleDateString('es-BO', { dateStyle: 'short', timeZone: TZ }) : ''

/** Fecha de hoy en Bolivia como YYYY-MM-DD (para inputs type="date"). */
const hoyISO = (): string => new Date().toLocaleDateString('en-CA', { timeZone: TZ })

interface ErrorConRespuesta {
  response?: { data?: { message?: string | string[] } }
  code?: string
  message?: string
}

function errorMessage(e: unknown): string {
  const err = e as ErrorConRespuesta
  const msg = err?.response?.data?.message
  if (msg) return Array.isArray(msg) ? msg.join(' · ') : msg
  if (err?.code === 'ERR_NETWORK')
    return 'No hay conexión con el servidor. ¿Está corriendo el backend?'
  return err?.message || 'Ocurrió un error inesperado'
}

const nombreCliente = (c?: Pick<Cliente, 'nombre' | 'apellido'> | null): string =>
  c ? [c.nombre, c.apellido].filter(Boolean).join(' ') : 'Sin cliente'

const TIPOS_DOCUMENTO: {
  value: TipoDocumento
  label: string
  corto: string
  placeholder: string
}[] = [
  { value: 'CI', label: 'Cédula de identidad (CI)', corto: 'CI', placeholder: 'Ej. 5648912' },
  { value: 'NIT', label: 'NIT', corto: 'NIT', placeholder: 'Ej. 1029384015' },
  {
    value: 'CARNET_EXTRANJERO',
    label: 'Carnet de extranjero',
    corto: 'C. Ext.',
    placeholder: 'Ej. E-8841237',
  },
  { value: 'PASAPORTE', label: 'Pasaporte', corto: 'Pasaporte', placeholder: 'Ej. AB123456' },
]

/** "CI 4567890", "C. Ext. E-8841237"… */
const documentoCliente = (c?: Pick<Cliente, 'tipoDocumento' | 'ciNit'> | null): string => {
  if (!c) return ''
  const tipo = TIPOS_DOCUMENTO.find((t) => t.value === c.tipoDocumento)?.corto ?? 'CI'
  return `${tipo} ${c.ciNit}`
}

// ---------- Comprobante imprimible ----------
const esc = (s: unknown): string =>
  String(s ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string,
  )

/** Abre una ventana con el comprobante de venta o compra listo para imprimir. */
function imprimirDocumento(tipo: 'venta' | 'compra', doc: Venta | Compra | null | undefined): void {
  if (!doc) return
  const esVenta = tipo === 'venta'
  const contraparte = esVenta
    ? nombreCliente((doc as Venta).cliente)
    : (doc as Compra).proveedor?.nombreEmpresa
  const pago = doc.pagos?.[0]
  const filas = (doc.detalles ?? [])
    .map(
      (d) => `<tr><td>${esc(d.producto?.nombre)}</td><td class="r">${d.cantidad}</td>
      <td class="r">${bs(d.precioUnitario)}</td><td class="r">${d.descuento > 0 ? bs(d.descuento) : '-'}</td>
      <td class="r">${bs(d.subtotal)}</td></tr>`,
    )
    .join('')
  const w = window.open('', '_blank', 'width=420,height=640')
  if (!w) return
  w.document
    .write(`<!doctype html><html><head><meta charset="utf-8"><title>${esVenta ? 'Venta' : 'Compra'} #${doc.id}</title>
  <style>
    body{font-family:system-ui,Arial,sans-serif;font-size:12px;margin:14px;color:#111}
    h1{font-size:18px;margin:0;text-align:center;letter-spacing:.08em}
    .c{text-align:center;color:#555;margin-bottom:8px} table{width:100%;border-collapse:collapse;margin-top:8px}
    th,td{padding:3px 2px;border-bottom:1px dashed #bbb;text-align:left} .r{text-align:right}
    .tot td{border:none;font-weight:700} .anul{color:#b00020;text-align:center;font-weight:700;font-size:15px}
  </style></head><body>
  <h1>RODAPRO</h1><div class="c">Repuestos mecánicos · Sucre, Bolivia</div>
  ${doc.estado === 'ANULADA' ? '<div class="anul">*** ANULADO ***</div>' : ''}
  <div><b>${esVenta ? 'Comprobante de venta' : 'Comprobante de compra'} N° ${doc.id}</b></div>
  <div>Fecha: ${fechaHora(doc.fecha)}</div>
  <div>${esVenta ? 'Cliente' : 'Proveedor'}: ${esc(contraparte)}</div>
  <div>Atendió: ${esc(doc.usuario?.nombreCompleto)}</div>
  <table><thead><tr><th>Producto</th><th class="r">Cant.</th><th class="r">P.Unit</th><th class="r">Desc.</th><th class="r">Subt.</th></tr></thead>
  <tbody>${filas}</tbody></table>
  <table class="tot">
    <tr><td colspan="4" class="r">Subtotal</td><td class="r">${bs(doc.subtotal)}</td></tr>
    <tr><td colspan="4" class="r">Descuento</td><td class="r">${bs(doc.descuento)}</td></tr>
    <tr><td colspan="4" class="r">TOTAL</td><td class="r">${bs(doc.total)}</td></tr>
  </table>
  ${pago ? `<div>Pago: ${esc(pago.metodoPago)}${pago.referencia ? ' · Ref: ' + esc(pago.referencia) : ''}</div>` : ''}
  <p class="c" style="margin-top:14px">¡Gracias por su preferencia!</p>
  <script>window.onload=()=>{window.print();}<\/script></body></html>`)
  w.document.close()
}

export {
  getTokenFromLocalStorage,
  parseJwt,
  rutaInicial,
  puedeEscribirCatalogo,
  num,
  bs,
  round2,
  fechaHora,
  fecha,
  hoyISO,
  errorMessage,
  nombreCliente,
  TIPOS_DOCUMENTO,
  documentoCliente,
  imprimirDocumento,
}

/** Filtro de estado de las listas: todos / solo activos / solo inactivos. */
export type FiltroEstado = 'todos' | 'activos' | 'inactivos'

/** Convierte el filtro en el parámetro `estado` que espera la API (undefined = sin filtrar). */
export function estadoParam(filtro: FiltroEstado): boolean | undefined {
  if (filtro === 'activos') return true
  if (filtro === 'inactivos') return false
  return undefined
}
