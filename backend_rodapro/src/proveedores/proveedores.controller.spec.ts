import { Test, TestingModule } from '@nestjs/testing';
import { ProveedoresController } from './proveedores.controller';
import { ProveedoresService } from './proveedores.service';
import { createServiceMock } from '../common/testing/mocks';

describe('ProveedoresController', () => {
  let controller: ProveedoresController;

  const proveedor = {
    id: 1,
    nombreEmpresa: 'Importadora Andina',
    nit: '1023456021',
    telefono: '4-6451122',
    direccion: 'Sucre',
    email: 'ventas@andina.example',
    estado: true,
  };

  const serviceMock = createServiceMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProveedoresController],
      providers: [{ provide: ProveedoresService, useValue: serviceMock }],
    }).compile();

    controller = module.get<ProveedoresController>(ProveedoresController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe crear un proveedor', async () => {
    const dto = { nombreEmpresa: 'Importadora Andina', nit: '1023456021', telefono: '4-6451122' };
    serviceMock.create.mockResolvedValue(proveedor);

    const resultado = await controller.create(dto);

    expect(resultado).toEqual(proveedor);
    expect(serviceMock.create).toHaveBeenCalledWith(dto);
  });

  it('debe listar con paginación y filtros', async () => {
    const respuesta = { data: [proveedor], total: 1, page: 1, limit: 10, totalPages: 1 };
    const query = { page: 1, limit: 10, search: 'Andina', estado: true };
    serviceMock.findAll.mockResolvedValue(respuesta);

    const resultado = await controller.findAll(query);

    expect(resultado).toEqual(respuesta);
    expect(serviceMock.findAll).toHaveBeenCalledWith(query);
  });

  it('debe obtener un proveedor convirtiendo el id a número', async () => {
    serviceMock.findOne.mockResolvedValue(proveedor);

    const resultado = await controller.findOne('1');

    expect(resultado).toEqual(proveedor);
    expect(serviceMock.findOne).toHaveBeenCalledWith(1);
  });

  it('debe actualizar un proveedor', async () => {
    const dto = { nombreEmpresa: 'Importadora Andina S.R.L.' };
    serviceMock.update.mockResolvedValue({ ...proveedor, ...dto });

    const resultado = await controller.update('1', dto);

    expect(resultado.nombreEmpresa).toBe('Importadora Andina S.R.L.');
    expect(serviceMock.update).toHaveBeenCalledWith(1, dto);
  });

  it('debe eliminar un proveedor', async () => {
    serviceMock.remove.mockResolvedValue(proveedor);

    const resultado = await controller.remove('1');

    expect(resultado).toEqual(proveedor);
    expect(serviceMock.remove).toHaveBeenCalledWith(1);
  });
});
