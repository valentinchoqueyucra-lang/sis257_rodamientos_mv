import { Test, TestingModule } from '@nestjs/testing';
import { ComprasController } from './compras.controller';
import { ComprasService } from './compras.service';
import { MetodoPago } from '../common/enums';
import { Usuario } from '../usuarios/entities/usuario.entity';

describe('ComprasController', () => {
  let controller: ComprasController;

  const compra = { id: 20, total: 400 };
  const usuario = { id: 7 } as Usuario;

  const serviceMock = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    anular: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ComprasController],
      providers: [{ provide: ComprasService, useValue: serviceMock }],
    }).compile();

    controller = module.get<ComprasController>(ComprasController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe registrar una compra con el usuario actual', async () => {
    const dto = {
      idProveedor: 2,
      metodoPago: MetodoPago.QR,
      detalles: [{ idProducto: 1, cantidad: 10, precioUnitario: 42 }],
    };
    serviceMock.create.mockResolvedValue(compra);

    const resultado = await controller.create(dto, usuario);

    expect(resultado).toEqual(compra);
    expect(serviceMock.create).toHaveBeenCalledWith(dto, 7);
  });

  it('debe listar las compras con los filtros recibidos', async () => {
    const query = { page: 1, limit: 10 };
    const respuesta = { data: [compra], total: 1, page: 1, limit: 10, totalPages: 1 };
    serviceMock.findAll.mockResolvedValue(respuesta);

    const resultado = await controller.findAll(query);

    expect(resultado).toEqual(respuesta);
    expect(serviceMock.findAll).toHaveBeenCalledWith(query);
  });

  it('debe obtener una compra convirtiendo el id a número', async () => {
    serviceMock.findOne.mockResolvedValue(compra);

    const resultado = await controller.findOne('20');

    expect(resultado).toEqual(compra);
    expect(serviceMock.findOne).toHaveBeenCalledWith(20);
  });

  it('debe anular una compra con el motivo y el usuario actual', async () => {
    serviceMock.anular.mockResolvedValue({ ...compra, estado: 'ANULADA' });

    const resultado = await controller.anular('20', { motivo: 'Pedido duplicado' }, usuario);

    expect(resultado).toEqual({ ...compra, estado: 'ANULADA' });
    expect(serviceMock.anular).toHaveBeenCalledWith(20, 'Pedido duplicado', 7);
  });
});
