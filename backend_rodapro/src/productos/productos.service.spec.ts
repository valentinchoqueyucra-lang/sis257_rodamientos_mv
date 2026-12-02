import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ProductosService } from './productos.service';
import { Producto } from './entities/producto.entity';
import { MovimientoInventario } from '../movimientos-inventario/entities/movimiento-inventario.entity';
import { ReferenciaTipo, TipoMovimiento } from '../common/enums';
import {
  createDataSourceMock,
  createManagerMock,
  createQueryBuilderMock,
  createRepositoryMock,
} from '../common/testing/mocks';

describe('ProductosService', () => {
  let service: ProductosService;

  const producto = {
    id: 1,
    idCategoria: 2,
    codigo: 'FRE-001',
    nombre: 'Pastillas de freno',
    marca: 'Brembo',
    unidadMedida: 'JUEGO',
    precioCompra: 165,
    precioVenta: 240,
    stock: 10,
    stockMinimo: 5,
    estado: true,
  } as Producto;

  const dto = {
    idCategoria: 2,
    codigo: 'FRE-001',
    nombre: 'Pastillas de freno',
    precioCompra: 165,
    precioVenta: 240,
  };

  const repositoryMock = createRepositoryMock();
  const managerMock = createManagerMock();
  const dataSourceMock = createDataSourceMock(managerMock);

  beforeEach(async () => {
    jest.clearAllMocks();
    managerMock.save.mockImplementation((entidad: unknown) =>
      Promise.resolve(entidad instanceof Producto ? Object.assign(entidad, { id: 1 }) : entidad),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductosService,
        { provide: getRepositoryToken(Producto), useValue: repositoryMock },
        { provide: DataSource, useValue: dataSourceMock },
      ],
    }).compile();

    service = module.get<ProductosService>(ProductosService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('debe crear un producto sin movimiento si no tiene stock inicial', async () => {
      repositoryMock.findOne
        .mockResolvedValueOnce(null) // validación del código
        .mockResolvedValueOnce(producto); // findOne final

      const resultado = await service.create(dto, 3);

      expect(resultado).toEqual(producto);
      expect(managerMock.save).toHaveBeenCalledTimes(1);
    });

    it('debe registrar el stock inicial en el kardex', async () => {
      repositoryMock.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(producto);

      await service.create({ ...dto, stock: 12 }, 3);

      expect(managerMock.save).toHaveBeenCalledTimes(2);
      const movimiento = managerMock.save.mock.calls[1][0] as MovimientoInventario;
      expect(movimiento).toBeInstanceOf(MovimientoInventario);
      expect(movimiento).toMatchObject({
        idProducto: 1,
        idUsuario: 3,
        tipoMovimiento: TipoMovimiento.ENTRADA,
        referenciaTipo: ReferenciaTipo.STOCK_INICIAL,
        cantidad: 12,
        stockAnterior: 0,
        stockResultante: 12,
      });
    });

    it('debe lanzar ConflictException si el código ya existe', async () => {
      repositoryMock.findOne.mockResolvedValue(producto);

      await expect(service.create(dto, 3)).rejects.toThrow(ConflictException);
      expect(dataSourceMock.transaction).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('debe retornar la lista paginada de productos', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[producto], 21]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.findAll({ page: 3, limit: 10 });

      expect(resultado).toEqual({ data: [producto], total: 21, page: 3, limit: 10, totalPages: 3 });
      expect(qb.skip).toHaveBeenCalledWith(20);
      expect(qb.take).toHaveBeenCalledWith(10);
    });

    it('debe filtrar por categoría, estado y búsqueda', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({ idCategoria: 2, estado: true, search: 'freno' } as never);

      expect(qb.andWhere).toHaveBeenCalledWith('productos.idCategoria = :idCategoria', {
        idCategoria: 2,
      });
      expect(qb.andWhere).toHaveBeenCalledWith('productos.estado = :estado', { estado: true });
      expect(qb.andWhere).toHaveBeenCalledTimes(3);
    });

    it('debe filtrar los productos inactivos cuando estado es false', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({ estado: false } as never);

      expect(qb.andWhere).toHaveBeenCalledWith('productos.estado = :estado', { estado: false });
    });

    it('debe omitir el filtro de estado cuando no se informa', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({} as never);

      expect(qb.andWhere).not.toHaveBeenCalled();
    });
  });

  describe('findStockBajo', () => {
    it('debe retornar solo los productos activos con stock menor o igual al mínimo', async () => {
      const qb = createQueryBuilderMock();
      qb.getMany.mockResolvedValue([producto]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.findStockBajo();

      expect(resultado).toEqual([producto]);
      expect(qb.where).toHaveBeenCalledWith('productos.stock <= productos.stockMinimo');
      expect(qb.andWhere).toHaveBeenCalledWith('productos.estado = true');
    });
  });

  describe('findOne', () => {
    it('debe retornar un producto por su id', async () => {
      repositoryMock.findOne.mockResolvedValue(producto);

      const resultado = await service.findOne(1);

      expect(resultado).toEqual(producto);
      expect(repositoryMock.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: { categoria: true },
      });
    });

    it('debe lanzar NotFoundException si el producto no existe', async () => {
      repositoryMock.findOne.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('debe actualizar un producto', async () => {
      repositoryMock.findOne
        .mockResolvedValueOnce({ ...producto }) // findOne inicial
        .mockResolvedValueOnce({ ...producto, nombre: 'Pastillas Premium' }); // findOne final
      repositoryMock.save.mockImplementation((datos: unknown) => Promise.resolve(datos));

      const resultado = await service.update(1, { nombre: 'Pastillas Premium' });

      expect(resultado.nombre).toBe('Pastillas Premium');
      expect(repositoryMock.save).toHaveBeenCalledWith(
        expect.objectContaining({ nombre: 'Pastillas Premium' }),
      );
    });

    it('debe permitir desactivar un producto', async () => {
      repositoryMock.findOne
        .mockResolvedValueOnce({ ...producto })
        .mockResolvedValueOnce({ ...producto, estado: false });

      const resultado = await service.update(1, { estado: false });

      expect(repositoryMock.save).toHaveBeenCalledWith(expect.objectContaining({ estado: false }));
      expect(resultado.estado).toBe(false);
    });

    it('debe lanzar ConflictException si el nuevo código ya existe', async () => {
      repositoryMock.findOne
        .mockResolvedValueOnce({ ...producto })
        .mockResolvedValueOnce({ ...producto, id: 2, codigo: 'FRE-002' });

      await expect(service.update(1, { codigo: 'FRE-002' })).rejects.toThrow(ConflictException);
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si el producto a actualizar no existe', async () => {
      repositoryMock.findOne.mockResolvedValue(null);

      await expect(service.update(99, { nombre: 'X' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('debe eliminar (borrado lógico) un producto', async () => {
      repositoryMock.findOne.mockResolvedValue(producto);
      repositoryMock.softRemove.mockResolvedValue(producto);

      const resultado = await service.remove(1);

      expect(resultado).toEqual(producto);
      expect(repositoryMock.softRemove).toHaveBeenCalledWith(producto);
    });

    it('debe lanzar NotFoundException si el producto a eliminar no existe', async () => {
      repositoryMock.findOne.mockResolvedValue(null);

      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
    });
  });
});
