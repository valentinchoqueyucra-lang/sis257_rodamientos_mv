import { Test, TestingModule } from '@nestjs/testing';
import { ClientesController } from './clientes.controller';
import { ClientesService } from './clientes.service';
import { createServiceMock } from '../common/testing/mocks';

describe('ClientesController', () => {
  let controller: ClientesController;

  const cliente = {
    id: 1,
    nombre: 'Juan',
    apellido: 'Mamani',
    tipoDocumento: 'CI',
    ciNit: '4567890',
    telefono: '71234567',
    direccion: 'Sucre',
    estado: true,
  };

  const serviceMock = createServiceMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientesController],
      providers: [{ provide: ClientesService, useValue: serviceMock }],
    }).compile();

    controller = module.get<ClientesController>(ClientesController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe crear un cliente', async () => {
    const dto = {
      nombre: 'Juan',
      apellido: 'Mamani',
      tipoDocumento: 'CI',
      ciNit: '4567890',
      telefono: '71234567',
    };
    serviceMock.create.mockResolvedValue(cliente);

    const resultado = await controller.create(dto);

    expect(resultado).toEqual(cliente);
    expect(serviceMock.create).toHaveBeenCalledWith(dto);
  });

  it('debe listar con paginación y filtros', async () => {
    const respuesta = { data: [cliente], total: 1, page: 1, limit: 10, totalPages: 1 };
    const query = { page: 1, limit: 10, search: 'Mamani', estado: true };
    serviceMock.findAll.mockResolvedValue(respuesta);

    const resultado = await controller.findAll(query);

    expect(resultado).toEqual(respuesta);
    expect(serviceMock.findAll).toHaveBeenCalledWith(query);
  });

  it('debe obtener un cliente convirtiendo el id a número', async () => {
    serviceMock.findOne.mockResolvedValue(cliente);

    const resultado = await controller.findOne('1');

    expect(resultado).toEqual(cliente);
    expect(serviceMock.findOne).toHaveBeenCalledWith(1);
  });

  it('debe actualizar un cliente', async () => {
    const dto = { nombre: 'Juan Carlos' };
    serviceMock.update.mockResolvedValue({ ...cliente, ...dto });

    const resultado = await controller.update('1', dto);

    expect(resultado.nombre).toBe('Juan Carlos');
    expect(serviceMock.update).toHaveBeenCalledWith(1, dto);
  });

  it('debe eliminar un cliente', async () => {
    serviceMock.remove.mockResolvedValue(cliente);

    const resultado = await controller.remove('1');

    expect(resultado).toEqual(cliente);
    expect(serviceMock.remove).toHaveBeenCalledWith(1);
  });
});
