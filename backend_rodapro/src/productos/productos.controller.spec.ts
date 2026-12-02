import { Test, TestingModule } from '@nestjs/testing';
import { ProductosController } from './productos.controller';
import { ProductosService } from './productos.service';
import { Usuario } from '../usuarios/entities/usuario.entity';

describe('ProductosController', () => {
  let controller: ProductosController;

  const producto = { id: 1, codigo: 'FRE-001', nombre: 'Pastillas de freno' };
  const usuario = { id: 3 } as Usuario;

  const serviceMock = {
    create: jest.fn(),
    findAll: jest.fn(),
    findStockBajo: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductosController],
      providers: [{ provide: ProductosService, useValue: serviceMock }],
    }).compile();

    controller = module.get<ProductosController>(ProductosController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe crear un producto con el usuario actual', async () => {
    const dto = {
      idCategoria: 2,
      codigo: 'FRE-001',
      nombre: 'Pastillas de freno',
      precioCompra: 165,
      precioVenta: 240,
    };
    serviceMock.create.mockResolvedValue(producto);

    const resultado = await controller.create(dto, usuario);

    expect(resultado).toEqual(producto);
    expect(serviceMock.create).toHaveBeenCalledWith(dto, 3);
  });

  it('debe listar los productos con paginación y filtros', async () => {
    const query = { page: 1, limit: 10, estado: true };
    const respuesta = { data: [producto], total: 1, page: 1, limit: 10, totalPages: 1 };
    serviceMock.findAll.mockResolvedValue(respuesta);

    const resultado = await controller.findAll(query);

    expect(resultado).toEqual(respuesta);
    expect(serviceMock.findAll).toHaveBeenCalledWith(query);
  });

  it('debe listar los productos con stock bajo', async () => {
    serviceMock.findStockBajo.mockResolvedValue([producto]);

    const resultado = await controller.findStockBajo();

    expect(resultado).toEqual([producto]);
  });

  it('debe obtener un producto convirtiendo el id a número', async () => {
    serviceMock.findOne.mockResolvedValue(producto);

    const resultado = await controller.findOne('1');

    expect(resultado).toEqual(producto);
    expect(serviceMock.findOne).toHaveBeenCalledWith(1);
  });

  it('debe actualizar un producto', async () => {
    const dto = { nombre: 'Pastillas Premium' };
    serviceMock.update.mockResolvedValue({ ...producto, ...dto });

    const resultado = await controller.update('1', dto);

    expect(resultado.nombre).toBe('Pastillas Premium');
    expect(serviceMock.update).toHaveBeenCalledWith(1, dto);
  });

  it('debe eliminar un producto', async () => {
    serviceMock.remove.mockResolvedValue(producto);

    const resultado = await controller.remove('1');

    expect(resultado).toEqual(producto);
    expect(serviceMock.remove).toHaveBeenCalledWith(1);
  });
});
