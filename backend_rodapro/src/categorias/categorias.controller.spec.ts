import { Test, TestingModule } from '@nestjs/testing';
import { CategoriasController } from './categorias.controller';
import { CategoriasService } from './categorias.service';
import { createServiceMock } from '../common/testing/mocks';

describe('CategoriasController', () => {
  let controller: CategoriasController;

  const categoria = { id: 1, nombre: 'Frenos', descripcion: 'Pastillas y discos', estado: true };

  const serviceMock = createServiceMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriasController],
      providers: [{ provide: CategoriasService, useValue: serviceMock }],
    }).compile();

    controller = module.get<CategoriasController>(CategoriasController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe crear una categoría', async () => {
    const dto = { nombre: 'Frenos', descripcion: 'Pastillas y discos' };
    serviceMock.create.mockResolvedValue(categoria);

    const resultado = await controller.create(dto);

    expect(resultado).toEqual(categoria);
    expect(serviceMock.create).toHaveBeenCalledWith(dto);
  });

  it('debe listar todas las categorías', async () => {
    serviceMock.findAll.mockResolvedValue([categoria]);

    const resultado = await controller.findAll();

    expect(resultado).toEqual([categoria]);
    expect(serviceMock.findAll).toHaveBeenCalledWith(undefined);
  });

  it('debe listar las categorías filtrando por estado', async () => {
    serviceMock.findAll.mockResolvedValue([categoria]);

    await controller.findAll(true);

    expect(serviceMock.findAll).toHaveBeenCalledWith(true);
  });

  it('debe obtener una categoría convirtiendo el id a número', async () => {
    serviceMock.findOne.mockResolvedValue(categoria);

    const resultado = await controller.findOne('1');

    expect(resultado).toEqual(categoria);
    expect(serviceMock.findOne).toHaveBeenCalledWith(1);
  });

  it('debe actualizar una categoría', async () => {
    const dto = { nombre: 'Frenos y discos' };
    serviceMock.update.mockResolvedValue({ ...categoria, ...dto });

    const resultado = await controller.update('1', dto);

    expect(resultado.nombre).toBe('Frenos y discos');
    expect(serviceMock.update).toHaveBeenCalledWith(1, dto);
  });

  it('debe eliminar una categoría', async () => {
    serviceMock.remove.mockResolvedValue(categoria);

    const resultado = await controller.remove('1');

    expect(resultado).toEqual(categoria);
    expect(serviceMock.remove).toHaveBeenCalledWith(1);
  });
});
