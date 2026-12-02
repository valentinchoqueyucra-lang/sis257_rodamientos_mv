import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { EstadoDocumento } from '../common/enums';

const HOY = `(now() AT TIME ZONE 'America/La_Paz')::date`;
const MES = `date_trunc('month', now() AT TIME ZONE 'America/La_Paz')::date`;
const FECHA_LOCAL = (col: string) => `(${col} AT TIME ZONE 'America/La_Paz')::date`;
const OK = EstadoDocumento.COMPLETADA;

@Injectable()
export class ReportesService {
  constructor(private readonly dataSource: DataSource) {}

  async resumen() {
    const q = <T = any>(sql: string) => this.dataSource.query(sql) as Promise<T[]>;

    const [ventasHoy, ventasMes, comprasMes, conteos, ultimos7Dias, topProductos, ventasPorMetodo] =
      await Promise.all([
        q(`SELECT COALESCE(SUM(total),0)::float8 AS total, COUNT(*)::int AS cantidad
           FROM ventas WHERE estado = '${OK}' AND fecha_eliminacion IS NULL
             AND ${FECHA_LOCAL('fecha')} = ${HOY}`),
        q(`SELECT COALESCE(SUM(total),0)::float8 AS total, COUNT(*)::int AS cantidad
           FROM ventas WHERE estado = '${OK}' AND fecha_eliminacion IS NULL
             AND ${FECHA_LOCAL('fecha')} >= ${MES}`),
        q(`SELECT COALESCE(SUM(total),0)::float8 AS total, COUNT(*)::int AS cantidad
           FROM compras WHERE estado = '${OK}' AND fecha_eliminacion IS NULL
             AND ${FECHA_LOCAL('fecha')} >= ${MES}`),
        q(`SELECT
             (SELECT COUNT(*) FROM productos WHERE fecha_eliminacion IS NULL)::int AS "totalProductos",
             (SELECT COUNT(*) FROM productos WHERE fecha_eliminacion IS NULL AND stock <= stock_minimo)::int AS "stockBajo",
             (SELECT COUNT(*) FROM clientes WHERE fecha_eliminacion IS NULL)::int AS "totalClientes"`),
        q(`SELECT to_char(d::date, 'YYYY-MM-DD') AS fecha, COALESCE(SUM(v.total),0)::float8 AS total
           FROM generate_series(${HOY} - 6, ${HOY}, interval '1 day') d
           LEFT JOIN ventas v ON v.estado = '${OK}' AND v.fecha_eliminacion IS NULL
             AND ${FECHA_LOCAL('v.fecha')} = d::date
           GROUP BY d ORDER BY d`),
        q(`SELECT p.nombre, SUM(dv.cantidad)::int AS cantidad, SUM(dv.subtotal)::float8 AS total
           FROM detalles_venta dv
           JOIN ventas v ON v.id = dv.id_venta AND v.estado = '${OK}' AND v.fecha_eliminacion IS NULL
           JOIN productos p ON p.id = dv.id_producto
           WHERE ${FECHA_LOCAL('v.fecha')} >= ${MES}
           GROUP BY p.id, p.nombre ORDER BY SUM(dv.cantidad) DESC LIMIT 5`),
        q(`SELECT pg.metodo_pago AS "metodoPago", COALESCE(SUM(pg.monto),0)::float8 AS total
           FROM pagos pg WHERE pg.anulado = false AND pg.id_venta IS NOT NULL
             AND pg.fecha_eliminacion IS NULL AND ${FECHA_LOCAL('pg.fecha')} >= ${MES}
           GROUP BY pg.metodo_pago ORDER BY 2 DESC`),
      ]);

    return {
      ventasHoy: ventasHoy[0],
      ventasMes: ventasMes[0],
      comprasMes: comprasMes[0],
      ...conteos[0],
      ultimos7Dias,
      topProductos,
      ventasPorMetodo,
    };
  }
}
