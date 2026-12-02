import { Test, TestingModule } from '@nestjs/testing';
import { PagosController } from './pagos.controller';
import { PagosService } from './pagos.service';

describe('PagosController', () => {
  let controller: PagosController;

  const pago = { id: 1, idVenta: 10, monto: 190 };

  const serviceMock = {
    findAll: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PagosController],
      providers: [{ provide: PagosService, useValue: serviceMock }],
    }).compile();

    controller = module.get<PagosController>(PagosController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe listar los pagos con los filtros recibidos', async () => {
    const query = { page: 1, limit: 10 };
    const respuesta = { data: [pago], total: 1, page: 1, limit: 10, totalPages: 1 };
    serviceMock.findAll.mockResolvedValue(respuesta);

    const resultado = await controller.findAll(query);

    expect(resultado).toEqual(respuesta);
    expect(serviceMock.findAll).toHaveBeenCalledWith(query);
  });

  it('debe obtener un pago convirtiendo el id a número', async () => {
    serviceMock.findOne.mockResolvedValue(pago);

    const resultado = await controller.findOne('1');

    expect(resultado).toEqual(pago);
    expect(serviceMock.findOne).toHaveBeenCalledWith(1);
  });
});
