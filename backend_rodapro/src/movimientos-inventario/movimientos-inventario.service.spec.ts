import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { MovimientosInventarioService } from './movimientos-inventario.service';
import { MovimientoInventario } from './entities/movimiento-inventario.entity';
import { Producto } from '../productos/entities/producto.entity';
import { ReferenciaTipo, TipoMovimiento } from '../common/enums';
import {
  createDataSourceMock,
  createManagerMock,
  createQueryBuilderMock,
  createRepositoryMock,
} from '../common/testing/mocks';

describe('MovimientosInventarioService', () => {
  let service: MovimientosInventarioService;

  const movimiento = {
    id: 5,
    idProducto: 1,
    tipoMovimiento: TipoMovimiento.ENTRADA,
    cantidad: 3,
    stockAnterior: 10,
    stockResultante: 13,
  } as MovimientoInventario;

  const repositoryMock = createRepositoryMock();
  const managerMock = createManagerMock();
  const dataSourceMock = createDataSourceMock(managerMock);

  beforeEach(async () => {
    jest.clearAllMocks();
    managerMock.save.mockImplementation((entidad: unknown) =>
      Promise.resolve(
        entidad instanceof MovimientoInventario ? Object.assign(entidad, { id: 5 }) : entidad,
      ),
    );
    repositoryMock.findOne.mockResolvedValue(movimiento);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MovimientosInventarioService,
        { provide: getRepositoryToken(MovimientoInventario), useValue: repositoryMock },
        { provide: DataSource, useValue: dataSourceMock },
      ],
    }).compile();

    service = module.get<MovimientosInventarioService>(MovimientosInventarioService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('ajustar', () => {
    it('debe sumar stock en un ajuste de ENTRADA y registrar el movimiento', async () => {
      const producto = { id: 1, stock: 10 } as Producto;
      managerMock.findOne.mockResolvedValue(producto);

      const resultado = await service.ajustar(
        {
          idProducto: 1,
          tipoMovimiento: TipoMovimiento.ENTRADA,
          cantidad: 3,
          observacion: 'Conteo',
        },
        4,
      );

      expect(resultado).toEqual(movimiento);
      expect(producto.stock).toBe(13);

      const guardado = managerMock.save.mock.calls
        .map(([entidad]) => entidad)
        .find(e => e instanceof MovimientoInventario) as MovimientoInventario;
      expect(guardado).toMatchObject({
        idProducto: 1,
        idUsuario: 4,
        tipoMovimiento: TipoMovimiento.ENTRADA,
        referenciaTipo: ReferenciaTipo.AJUSTE,
        cantidad: 3,
        stockAnterior: 10,
        stockResultante: 13,
        observacion: 'Conteo',
      });
    });

    it('debe restar stock en un ajuste de SALIDA', async () => {
      const producto = { id: 1, stock: 10 } as Producto;
      managerMock.findOne.mockResolvedValue(producto);

      await service.ajustar(
        { idProducto: 1, tipoMovimiento: TipoMovimiento.SALIDA, cantidad: 4, observacion: 'Merma' },
        4,
      );

      expect(producto.stock).toBe(6);
    });

    it('debe lanzar NotFoundException si el producto no existe', async () => {
      managerMock.findOne.mockResolvedValue(null);

      await expect(
        service.ajustar(
          { idProducto: 99, tipoMovimiento: TipoMovimiento.ENTRADA, cantidad: 1, observacion: 'X' },
          4,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('debe lanzar BadRequestException si el ajuste deja el stock negativo', async () => {
      managerMock.findOne.mockResolvedValue({ id: 1, stock: 2 } as Producto);

      await expect(
        service.ajustar(
          { idProducto: 1, tipoMovimiento: TipoMovimiento.SALIDA, cantidad: 5, observacion: 'X' },
          4,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(managerMock.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('debe retornar el kardex paginado', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[movimiento], 12]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.findAll({ page: 2, limit: 5 });

      expect(resultado).toEqual({
        data: [movimiento],
        total: 12,
        page: 2,
        limit: 5,
        totalPages: 3,
      });
      expect(qb.skip).toHaveBeenCalledWith(5);
      expect(qb.take).toHaveBeenCalledWith(5);
    });

    it('debe aplicar los filtros de producto, tipo, fechas y búsqueda', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({
        idProducto: 1,
        tipoMovimiento: TipoMovimiento.SALIDA,
        desde: '2026-01-01',
        hasta: '2026-01-31',
        search: 'venta',
      } as never);

      expect(qb.andWhere).toHaveBeenCalledWith('movimientos.idProducto = :idProducto', {
        idProducto: 1,
      });
      expect(qb.andWhere).toHaveBeenCalledWith('movimientos.tipoMovimiento = :tipoMovimiento', {
        tipoMovimiento: TipoMovimiento.SALIDA,
      });
      // producto + tipo + desde + hasta + búsqueda
      expect(qb.andWhere).toHaveBeenCalledTimes(5);
    });
  });

  describe('findOne', () => {
    it('debe retornar un movimiento por su id', async () => {
      const resultado = await service.findOne(5);

      expect(resultado).toEqual(movimiento);
      expect(repositoryMock.findOne).toHaveBeenCalledWith({
        where: { id: 5 },
        relations: { producto: true, usuario: true },
      });
    });

    it('debe lanzar NotFoundException si el movimiento no existe', async () => {
      repositoryMock.findOne.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });
});
