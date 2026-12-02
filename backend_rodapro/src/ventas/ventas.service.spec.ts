import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { VentasService } from './ventas.service';
import { Venta } from './entities/venta.entity';
import { Producto } from '../productos/entities/producto.entity';
import { Pago } from '../pagos/entities/pago.entity';
import { MovimientoInventario } from '../movimientos-inventario/entities/movimiento-inventario.entity';
import { EstadoDocumento, MetodoPago, ReferenciaTipo, TipoMovimiento } from '../common/enums';
import {
  createDataSourceMock,
  createManagerMock,
  createQueryBuilderMock,
  createRepositoryMock,
} from '../common/testing/mocks';

describe('VentasService', () => {
  let service: VentasService;

  const crearProducto = (datos: Partial<Producto> = {}) =>
    ({
      id: 1,
      nombre: 'Pastillas de freno',
      precioVenta: 100,
      stock: 10,
      estado: true,
      ...datos,
    }) as Producto;

  const venta = { id: 10, total: 190, estado: EstadoDocumento.COMPLETADA } as Venta;

  const repositoryMock = createRepositoryMock();
  const managerMock = createManagerMock();
  const dataSourceMock = createDataSourceMock(managerMock);

  /** Guarda devolviendo la misma entidad; a la venta le asigna su id. */
  const guardarConId = (entidad: unknown) =>
    Promise.resolve(entidad instanceof Venta ? Object.assign(entidad, { id: 10 }) : entidad);

  beforeEach(async () => {
    jest.clearAllMocks();
    managerMock.save.mockImplementation(guardarConId);
    repositoryMock.findOne.mockResolvedValue(venta);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VentasService,
        { provide: getRepositoryToken(Venta), useValue: repositoryMock },
        { provide: DataSource, useValue: dataSourceMock },
      ],
    }).compile();

    service = module.get<VentasService>(VentasService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('debe registrar la venta, descontar stock, crear el movimiento y el pago', async () => {
      const producto = crearProducto();
      managerMock.find.mockResolvedValue([producto]);

      const resultado = await service.create(
        {
          metodoPago: MetodoPago.EFECTIVO,
          descuento: 10,
          detalles: [{ idProducto: 1, cantidad: 2, descuento: 0 }],
        },
        5,
      );

      expect(resultado).toEqual(venta);
      expect(producto.stock).toBe(8);

      const guardados = managerMock.save.mock.calls.map(([entidad]) => entidad);
      const ventaGuardada = guardados.find(e => e instanceof Venta) as Venta;
      expect(ventaGuardada).toMatchObject({
        idUsuario: 5,
        subtotal: 200,
        descuento: 10,
        total: 190,
        estado: EstadoDocumento.COMPLETADA,
      });

      const movimientos = guardados.find(
        e => Array.isArray(e) && e[0] instanceof MovimientoInventario,
      ) as MovimientoInventario[];
      expect(movimientos[0]).toMatchObject({
        tipoMovimiento: TipoMovimiento.SALIDA,
        referenciaTipo: ReferenciaTipo.VENTA,
        cantidad: 2,
        stockAnterior: 10,
        stockResultante: 8,
      });

      const pago = guardados.find(e => e instanceof Pago) as Pago;
      expect(pago).toMatchObject({ idVenta: 10, monto: 190, metodoPago: MetodoPago.EFECTIVO });
    });

    it('debe aplicar el descuento por línea al subtotal', async () => {
      managerMock.find.mockResolvedValue([crearProducto()]);

      await service.create(
        { metodoPago: MetodoPago.QR, detalles: [{ idProducto: 1, cantidad: 3, descuento: 30 }] },
        5,
      );

      const ventaGuardada = managerMock.save.mock.calls
        .map(([entidad]) => entidad)
        .find(e => e instanceof Venta) as Venta;
      expect(ventaGuardada.subtotal).toBe(270);
      expect(ventaGuardada.total).toBe(270);
    });

    it('debe validar que el cliente exista y esté activo cuando se informa', async () => {
      managerMock.findOneBy.mockResolvedValue({ id: 3, estado: true });
      managerMock.find.mockResolvedValue([crearProducto()]);

      await service.create(
        {
          idCliente: 3,
          metodoPago: MetodoPago.EFECTIVO,
          detalles: [{ idProducto: 1, cantidad: 1 }],
        },
        5,
      );

      expect(managerMock.findOneBy).toHaveBeenCalled();
    });

    it('debe lanzar BadRequestException si hay productos repetidos', async () => {
      await expect(
        service.create(
          {
            metodoPago: MetodoPago.EFECTIVO,
            detalles: [
              { idProducto: 1, cantidad: 1 },
              { idProducto: 1, cantidad: 2 },
            ],
          },
          5,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(dataSourceMock.transaction).not.toHaveBeenCalled();
    });

    it('debe lanzar BadRequestException si el cliente no existe', async () => {
      managerMock.findOneBy.mockResolvedValue(null);

      await expect(
        service.create(
          {
            idCliente: 99,
            metodoPago: MetodoPago.EFECTIVO,
            detalles: [{ idProducto: 1, cantidad: 1 }],
          },
          5,
        ),
      ).rejects.toThrow('El cliente no existe');
    });

    it('debe lanzar BadRequestException si el cliente está inactivo', async () => {
      managerMock.findOneBy.mockResolvedValue({ id: 3, estado: false });

      await expect(
        service.create(
          {
            idCliente: 3,
            metodoPago: MetodoPago.EFECTIVO,
            detalles: [{ idProducto: 1, cantidad: 1 }],
          },
          5,
        ),
      ).rejects.toThrow('El cliente está inactivo');
    });

    it('debe lanzar BadRequestException si el producto no existe', async () => {
      managerMock.find.mockResolvedValue([]);

      await expect(
        service.create(
          { metodoPago: MetodoPago.EFECTIVO, detalles: [{ idProducto: 7, cantidad: 1 }] },
          5,
        ),
      ).rejects.toThrow('El producto #7 no existe');
    });

    it('debe lanzar BadRequestException si el producto está inactivo', async () => {
      managerMock.find.mockResolvedValue([crearProducto({ estado: false })]);

      await expect(
        service.create(
          { metodoPago: MetodoPago.EFECTIVO, detalles: [{ idProducto: 1, cantidad: 1 }] },
          5,
        ),
      ).rejects.toThrow('está inactivo');
    });

    it('debe rechazar la venta si no hay stock suficiente', async () => {
      managerMock.find.mockResolvedValue([crearProducto({ stock: 1 })]);

      await expect(
        service.create(
          { metodoPago: MetodoPago.EFECTIVO, detalles: [{ idProducto: 1, cantidad: 2 }] },
          5,
        ),
      ).rejects.toThrow('Stock insuficiente');
      expect(managerMock.save).not.toHaveBeenCalled();
    });

    it('debe rechazar un descuento de línea mayor al importe de la línea', async () => {
      managerMock.find.mockResolvedValue([crearProducto()]);

      await expect(
        service.create(
          {
            metodoPago: MetodoPago.EFECTIVO,
            detalles: [{ idProducto: 1, cantidad: 1, descuento: 150 }],
          },
          5,
        ),
      ).rejects.toThrow('supera el importe de la línea');
    });

    it('debe rechazar un descuento global mayor al subtotal', async () => {
      managerMock.find.mockResolvedValue([crearProducto()]);

      await expect(
        service.create(
          {
            metodoPago: MetodoPago.EFECTIVO,
            descuento: 500,
            detalles: [{ idProducto: 1, cantidad: 1 }],
          },
          5,
        ),
      ).rejects.toThrow('El descuento global');
    });
  });

  describe('findAll', () => {
    it('debe retornar la lista paginada de ventas', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[venta], 25]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.findAll({ page: 2, limit: 10 });

      expect(resultado).toEqual({ data: [venta], total: 25, page: 2, limit: 10, totalPages: 3 });
      expect(qb.skip).toHaveBeenCalledWith(10);
      expect(qb.take).toHaveBeenCalledWith(10);
    });

    it('debe incluir los pagos de cada venta', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[venta], 1]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({ page: 1, limit: 10 });

      expect(qb.leftJoinAndSelect).toHaveBeenCalledWith('ventas.pagos', 'pagos');
    });

    it('debe aplicar los filtros de estado, fechas y búsqueda', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({
        estado: EstadoDocumento.ANULADA,
        desde: '2026-01-01',
        hasta: '2026-01-31',
        search: 'juan',
      } as never);

      expect(qb.andWhere).toHaveBeenCalledWith('ventas.estado = :estado', {
        estado: EstadoDocumento.ANULADA,
      });
      // estado + desde + hasta + búsqueda
      expect(qb.andWhere).toHaveBeenCalledTimes(4);
    });

    it('debe usar la página 1 y 10 registros por defecto sin filtros', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.findAll({} as never);

      expect(resultado).toMatchObject({ page: 1, limit: 10, totalPages: 0 });
      expect(qb.andWhere).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('debe retornar una venta con sus detalles y pagos', async () => {
      const resultado = await service.findOne(10);

      expect(resultado).toEqual(venta);
      expect(repositoryMock.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 10 },
          relations: expect.objectContaining({ pagos: true }) as unknown,
        }),
      );
    });

    it('debe lanzar NotFoundException si la venta no existe', async () => {
      repositoryMock.findOne.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('anular', () => {
    it('debe anular la venta, devolver el stock con un movimiento inverso y anular el pago', async () => {
      const ventaCompletada = { id: 10, estado: EstadoDocumento.COMPLETADA } as Venta;
      const producto = crearProducto({ stock: 8 });
      const pago = { id: 1, anulado: false } as Pago;
      managerMock.findOne.mockResolvedValue(ventaCompletada);
      managerMock.find
        .mockResolvedValueOnce([{ idVenta: 10, idProducto: 1, cantidad: 2 }]) // detalles
        .mockResolvedValueOnce([producto]) // productos
        .mockResolvedValueOnce([pago]); // pagos

      await service.anular(10, 'Error de digitación', 5);

      expect(producto.stock).toBe(10);
      expect(pago.anulado).toBe(true);
      expect(ventaCompletada.estado).toBe(EstadoDocumento.ANULADA);
      expect(ventaCompletada.motivoAnulacion).toBe('Error de digitación');

      const movimientos = managerMock.save.mock.calls
        .map(([entidad]) => entidad)
        .find(
          e => Array.isArray(e) && e[0] instanceof MovimientoInventario,
        ) as MovimientoInventario[];
      expect(movimientos[0]).toMatchObject({
        tipoMovimiento: TipoMovimiento.ENTRADA,
        referenciaTipo: ReferenciaTipo.ANULACION_VENTA,
        cantidad: 2,
        stockAnterior: 8,
        stockResultante: 10,
      });
    });

    it('debe lanzar NotFoundException si la venta no existe', async () => {
      managerMock.findOne.mockResolvedValue(null);

      await expect(service.anular(99, 'Motivo', 5)).rejects.toThrow(NotFoundException);
    });

    it('debe lanzar BadRequestException si la venta ya está anulada', async () => {
      managerMock.findOne.mockResolvedValue({ id: 10, estado: EstadoDocumento.ANULADA });

      await expect(service.anular(10, 'Motivo', 5)).rejects.toThrow('La venta ya está anulada');
      expect(managerMock.save).not.toHaveBeenCalled();
    });

    it('debe lanzar BadRequestException si un producto del detalle ya no existe', async () => {
      managerMock.findOne.mockResolvedValue({ id: 10, estado: EstadoDocumento.COMPLETADA });
      managerMock.find
        .mockResolvedValueOnce([{ idVenta: 10, idProducto: 1, cantidad: 2 }])
        .mockResolvedValueOnce([]);

      await expect(service.anular(10, 'Motivo', 5)).rejects.toThrow(BadRequestException);
    });
  });
});
