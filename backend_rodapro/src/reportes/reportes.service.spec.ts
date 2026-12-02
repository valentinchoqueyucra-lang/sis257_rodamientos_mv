import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { ReportesService } from './reportes.service';

describe('ReportesService', () => {
  let service: ReportesService;

  const dataSourceMock = { query: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [ReportesService, { provide: DataSource, useValue: dataSourceMock }],
    }).compile();

    service = module.get<ReportesService>(ReportesService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('resumen', () => {
    it('debe armar el resumen con los resultados de cada consulta', async () => {
      dataSourceMock.query
        .mockResolvedValueOnce([{ total: 500, cantidad: 3 }]) // ventas de hoy
        .mockResolvedValueOnce([{ total: 9000, cantidad: 40 }]) // ventas del mes
        .mockResolvedValueOnce([{ total: 4000, cantidad: 6 }]) // compras del mes
        .mockResolvedValueOnce([{ totalProductos: 54, stockBajo: 3, totalClientes: 25 }]) // conteos
        .mockResolvedValueOnce([{ fecha: '2026-11-28', total: 500 }]) // últimos 7 días
        .mockResolvedValueOnce([{ nombre: 'Aceite 15W-40', cantidad: 20, total: 2800 }]) // top
        .mockResolvedValueOnce([{ metodoPago: 'EFECTIVO', total: 5000 }]); // por método

      const resultado = await service.resumen();

      expect(dataSourceMock.query).toHaveBeenCalledTimes(7);
      expect(resultado).toEqual({
        ventasHoy: { total: 500, cantidad: 3 },
        ventasMes: { total: 9000, cantidad: 40 },
        comprasMes: { total: 4000, cantidad: 6 },
        totalProductos: 54,
        stockBajo: 3,
        totalClientes: 25,
        ultimos7Dias: [{ fecha: '2026-11-28', total: 500 }],
        topProductos: [{ nombre: 'Aceite 15W-40', cantidad: 20, total: 2800 }],
        ventasPorMetodo: [{ metodoPago: 'EFECTIVO', total: 5000 }],
      });
    });

    it('debe considerar solo ventas y compras COMPLETADAS (no anuladas)', async () => {
      dataSourceMock.query.mockResolvedValue([{}]);

      await service.resumen();

      const consultas = dataSourceMock.query.mock.calls.map(([sql]) => String(sql));
      expect(consultas[0]).toContain("estado = 'COMPLETADA'");
      expect(consultas[2]).toContain("estado = 'COMPLETADA'");
    });

    it('debe usar la zona horaria de Bolivia en las fechas', async () => {
      dataSourceMock.query.mockResolvedValue([{}]);

      await service.resumen();

      const consultas = dataSourceMock.query.mock.calls.map(([sql]) => String(sql));
      expect(consultas[0]).toContain('America/La_Paz');
    });

    it('debe excluir pagos anulados del resumen por método de pago', async () => {
      dataSourceMock.query.mockResolvedValue([{}]);

      await service.resumen();

      const consultas = dataSourceMock.query.mock.calls.map(([sql]) => String(sql));
      expect(consultas[6]).toContain('anulado = false');
    });
  });
});
