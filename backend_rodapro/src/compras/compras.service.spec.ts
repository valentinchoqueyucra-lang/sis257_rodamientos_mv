import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ComprasService } from './compras.service';
import { Compra } from './entities/compra.entity';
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

describe('ComprasService', () => {
  let service: ComprasService;

  const crearProducto = (datos: Partial<Producto> = {}) =>
    ({
      id: 1,
      nombre: 'Filtro de aceite',
      precioCompra: 20,
      stock: 5,
      estado: true,
      ...datos,
    }) as Producto;

  const compra = { id: 20, total: 400, estado: EstadoDocumento.COMPLETADA } as Compra;

  const repositoryMock = createRepositoryMock();
  const managerMock = createManagerMock();
  const dataSourceMock = createDataSourceMock(managerMock);

  /** Guarda devolviendo la misma entidad; a la compra le asigna su id. */
  const guardarConId = (entidad: unknown) =>
    Promise.resolve(entidad instanceof Compra ? Object.assign(entidad, { id: 20 }) : entidad);

  beforeEach(async () => {
    jest.clearAllMocks();
    managerMock.save.mockImplementation(guardarConId);
    managerMock.findOneBy.mockResolvedValue({ id: 2, estado: true });
    repositoryMock.findOne.mockResolvedValue(compra);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ComprasService,
        { provide: getRepositoryToken(Compra), useValue: repositoryMock },
        { provide: DataSource, useValue: dataSourceMock },
      ],
    }).compile();

    service = module.get<ComprasService>(ComprasService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('debe registrar la compra, sumar stock, actualizar el costo y crear el movimiento y el pago', async () => {
      const producto = crearProducto();
      managerMock.find.mockResolvedValue([producto]);

      const resultado = await service.create(
        {
          idProveedor: 2,
          metodoPago: MetodoPago.QR,
          referencia: 'QR-123',
          descuento: 20,
          detalles: [{ idProducto: 1, cantidad: 10, precioUnitario: 42 }],
        },
        7,
      );

      expect(resultado).toEqual(compra);
      expect(producto.stock).toBe(15);
      expect(producto.precioCompra).toBe(42);

      const guardados = managerMock.save.mock.calls.map(([entidad]) => entidad);
      const compraGuardada = guardados.find(e => e instanceof Compra) as Compra;
      expect(compraGuardada).toMatchObject({
        idProveedor: 2,
        idUsuario: 7,
        subtotal: 420,
        descuento: 20,
        total: 400,
        estado: EstadoDocumento.COMPLETADA,
      });

      const movimientos = guardados.find(
        e => Array.isArray(e) && e[0] instanceof MovimientoInventario,
      ) as MovimientoInventario[];
      expect(movimientos[0]).toMatchObject({
        tipoMovimiento: TipoMovimiento.ENTRADA,
        referenciaTipo: ReferenciaTipo.COMPRA,
        cantidad: 10,
        stockAnterior: 5,
        stockResultante: 15,
      });

      const pago = guardados.find(e => e instanceof Pago) as Pago;
      expect(pago).toMatchObject({
        idCompra: 20,
        monto: 400,
        metodoPago: MetodoPago.QR,
        referencia: 'QR-123',
      });
    });

    it('debe lanzar BadRequestException si hay productos repetidos', async () => {
      await expect(
        service.create(
          {
            idProveedor: 2,
            metodoPago: MetodoPago.EFECTIVO,
            detalles: [
              { idProducto: 1, cantidad: 1, precioUnitario: 10 },
              { idProducto: 1, cantidad: 2, precioUnitario: 10 },
            ],
          },
          7,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(dataSourceMock.transaction).not.toHaveBeenCalled();
    });

    it('debe lanzar BadRequestException si el proveedor no existe', async () => {
      managerMock.findOneBy.mockResolvedValue(null);

      await expect(
        service.create(
          {
            idProveedor: 99,
            metodoPago: MetodoPago.EFECTIVO,
            detalles: [{ idProducto: 1, cantidad: 1, precioUnitario: 10 }],
          },
          7,
        ),
      ).rejects.toThrow('El proveedor no existe');
    });

    it('debe lanzar BadRequestException si el proveedor está inactivo', async () => {
      managerMock.findOneBy.mockResolvedValue({ id: 2, estado: false });

      await expect(
        service.create(
          {
            idProveedor: 2,
            metodoPago: MetodoPago.EFECTIVO,
            detalles: [{ idProducto: 1, cantidad: 1, precioUnitario: 10 }],
          },
          7,
        ),
      ).rejects.toThrow('El proveedor está inactivo');
    });

    it('debe lanzar BadRequestException si el producto no existe', async () => {
      managerMock.find.mockResolvedValue([]);

      await expect(
        service.create(
          {
            idProveedor: 2,
            metodoPago: MetodoPago.EFECTIVO,
            detalles: [{ idProducto: 8, cantidad: 1, precioUnitario: 10 }],
          },
          7,
        ),
      ).rejects.toThrow('El producto #8 no existe');
    });

    it('debe lanzar BadRequestException si el producto está inactivo', async () => {
      managerMock.find.mockResolvedValue([crearProducto({ estado: false })]);

      await expect(
        service.create(
          {
            idProveedor: 2,
            metodoPago: MetodoPago.EFECTIVO,
            detalles: [{ idProducto: 1, cantidad: 1, precioUnitario: 10 }],
          },
          7,
        ),
      ).rejects.toThrow('está inactivo');
    });

    it('debe rechazar un descuento de línea mayor al importe de la línea', async () => {
      managerMock.find.mockResolvedValue([crearProducto()]);

      await expect(
        service.create(
          {
            idProveedor: 2,
            metodoPago: MetodoPago.EFECTIVO,
            detalles: [{ idProducto: 1, cantidad: 1, precioUnitario: 10, descuento: 50 }],
          },
          7,
        ),
      ).rejects.toThrow('supera el importe de la línea');
    });

    it('debe rechazar un descuento global mayor al subtotal', async () => {
      managerMock.find.mockResolvedValue([crearProducto()]);

      await expect(
        service.create(
          {
            idProveedor: 2,
            metodoPago: MetodoPago.EFECTIVO,
            descuento: 1000,
            detalles: [{ idProducto: 1, cantidad: 1, precioUnitario: 10 }],
          },
          7,
        ),
      ).rejects.toThrow('El descuento global supera el subtotal');
    });
  });

  describe('findAll', () => {
    it('debe retornar la lista paginada de compras', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[compra], 11]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.findAll({ page: 2, limit: 10 });

      expect(resultado).toEqual({ data: [compra], total: 11, page: 2, limit: 10, totalPages: 2 });
      expect(qb.skip).toHaveBeenCalledWith(10);
    });

    it('debe incluir los pagos de cada compra', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[compra], 1]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({ page: 1, limit: 10 });

      expect(qb.leftJoinAndSelect).toHaveBeenCalledWith('compras.pagos', 'pagos');
    });

    it('debe aplicar los filtros de estado, fechas y búsqueda', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({
        estado: EstadoDocumento.COMPLETADA,
        desde: '2026-01-01',
        hasta: '2026-01-31',
        search: 'andina',
      } as never);

      expect(qb.andWhere).toHaveBeenCalledWith('compras.estado = :estado', {
        estado: EstadoDocumento.COMPLETADA,
      });
      expect(qb.andWhere).toHaveBeenCalledTimes(4);
    });
  });

  describe('findOne', () => {
    it('debe retornar una compra por su id', async () => {
      const resultado = await service.findOne(20);

      expect(resultado).toEqual(compra);
      expect(repositoryMock.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 20 } }),
      );
    });

    it('debe lanzar NotFoundException si la compra no existe', async () => {
      repositoryMock.findOne.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('anular', () => {
    it('debe anular la compra, descontar el stock con un movimiento inverso y anular el pago', async () => {
      const compraCompletada = { id: 20, estado: EstadoDocumento.COMPLETADA } as Compra;
      const producto = crearProducto({ stock: 15 });
      const pago = { id: 1, anulado: false } as Pago;
      managerMock.findOne.mockResolvedValue(compraCompletada);
      managerMock.find
        .mockResolvedValueOnce([{ idCompra: 20, idProducto: 1, cantidad: 10 }]) // detalles
        .mockResolvedValueOnce([producto]) // productos
        .mockResolvedValueOnce([pago]); // pagos

      await service.anular(20, 'Pedido duplicado', 7);

      expect(producto.stock).toBe(5);
      expect(pago.anulado).toBe(true);
      expect(compraCompletada.estado).toBe(EstadoDocumento.ANULADA);
      expect(compraCompletada.motivoAnulacion).toBe('Pedido duplicado');

      const movimientos = managerMock.save.mock.calls
        .map(([entidad]) => entidad)
        .find(
          e => Array.isArray(e) && e[0] instanceof MovimientoInventario,
        ) as MovimientoInventario[];
      expect(movimientos[0]).toMatchObject({
        tipoMovimiento: TipoMovimiento.SALIDA,
        referenciaTipo: ReferenciaTipo.ANULACION_COMPRA,
        cantidad: 10,
        stockAnterior: 15,
        stockResultante: 5,
      });
    });

    it('debe lanzar NotFoundException si la compra no existe', async () => {
      managerMock.findOne.mockResolvedValue(null);

      await expect(service.anular(99, 'Motivo', 7)).rejects.toThrow(NotFoundException);
    });

    it('debe lanzar BadRequestException si la compra ya está anulada', async () => {
      managerMock.findOne.mockResolvedValue({ id: 20, estado: EstadoDocumento.ANULADA });

      await expect(service.anular(20, 'Motivo', 7)).rejects.toThrow('La compra ya está anulada');
    });

    it('debe lanzar BadRequestException si parte del stock ya se vendió', async () => {
      managerMock.findOne.mockResolvedValue({ id: 20, estado: EstadoDocumento.COMPLETADA });
      managerMock.find
        .mockResolvedValueOnce([{ idCompra: 20, idProducto: 1, cantidad: 10 }])
        .mockResolvedValueOnce([crearProducto({ stock: 3 })]);

      await expect(service.anular(20, 'Motivo', 7)).rejects.toThrow('No se puede anular');
      expect(managerMock.save).not.toHaveBeenCalled();
    });

    it('debe lanzar BadRequestException si un producto del detalle ya no existe', async () => {
      managerMock.findOne.mockResolvedValue({ id: 20, estado: EstadoDocumento.COMPLETADA });
      managerMock.find
        .mockResolvedValueOnce([{ idCompra: 20, idProducto: 1, cantidad: 10 }])
        .mockResolvedValueOnce([]);

      await expect(service.anular(20, 'Motivo', 7)).rejects.toThrow(BadRequestException);
    });
  });
});
