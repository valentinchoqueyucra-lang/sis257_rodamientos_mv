import { Test, TestingModule } from '@nestjs/testing';
import { CatalogoController } from './catalogo.controller';
import { CatalogoService } from './catalogo.service';

describe('CatalogoController', () => {
  let controller: CatalogoController;

  const serviceMock = {
    tienda: jest.fn(),
    categorias: jest.fn(),
    productos: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CatalogoController],
      providers: [{ provide: CatalogoService, useValue: serviceMock }],
    }).compile();

    controller = module.get<CatalogoController>(CatalogoController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe retornar los datos de la tienda', () => {
    const tienda = { nombre: 'RODAPRO', whatsapp: '75776595' };
    serviceMock.tienda.mockReturnValue(tienda);

    expect(controller.tienda()).toEqual(tienda);
  });

  it('debe listar las categorías del catálogo', async () => {
    serviceMock.categorias.mockResolvedValue([{ id: 2, nombre: 'Frenos', total: 4 }]);

    const resultado = await controller.categorias();

    expect(resultado).toEqual([{ id: 2, nombre: 'Frenos', total: 4 }]);
  });

  it('debe listar los productos del catálogo con los filtros recibidos', async () => {
    const query = { page: 1, limit: 8, soloDisponibles: true };
    const respuesta = { data: [], total: 0, page: 1, limit: 8, totalPages: 0 };
    serviceMock.productos.mockResolvedValue(respuesta);

    const resultado = await controller.productos(query);

    expect(resultado).toEqual(respuesta);
    expect(serviceMock.productos).toHaveBeenCalledWith(query);
  });
});
