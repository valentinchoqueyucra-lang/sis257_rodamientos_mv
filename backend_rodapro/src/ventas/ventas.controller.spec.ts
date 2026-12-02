import { Test, TestingModule } from '@nestjs/testing';
import { VentasController } from './ventas.controller';
import { VentasService } from './ventas.service';
import { MetodoPago } from '../common/enums';
import { Usuario } from '../usuarios/entities/usuario.entity';

describe('VentasController', () => {
  let controller: VentasController;

  const venta = { id: 10, total: 190 };
  const usuario = { id: 5 } as Usuario;

  const serviceMock = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    anular: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [VentasController],
      providers: [{ provide: VentasService, useValue: serviceMock }],
    }).compile();

    controller = module.get<VentasController>(VentasController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe registrar una venta con el usuario actual', async () => {
    const dto = { metodoPago: MetodoPago.EFECTIVO, detalles: [{ idProducto: 1, cantidad: 2 }] };
    serviceMock.create.mockResolvedValue(venta);

    const resultado = await controller.create(dto, usuario);

    expect(resultado).toEqual(venta);
    expect(serviceMock.create).toHaveBeenCalledWith(dto, 5);
  });

  it('debe listar las ventas con los filtros recibidos', async () => {
    const query = { page: 1, limit: 10 };
    const respuesta = { data: [venta], total: 1, page: 1, limit: 10, totalPages: 1 };
    serviceMock.findAll.mockResolvedValue(respuesta);

    const resultado = await controller.findAll(query);

    expect(resultado).toEqual(respuesta);
    expect(serviceMock.findAll).toHaveBeenCalledWith(query);
  });

  it('debe obtener una venta convirtiendo el id a número', async () => {
    serviceMock.findOne.mockResolvedValue(venta);

    const resultado = await controller.findOne('10');

    expect(resultado).toEqual(venta);
    expect(serviceMock.findOne).toHaveBeenCalledWith(10);
  });

  it('debe anular una venta con el motivo y el usuario actual', async () => {
    serviceMock.anular.mockResolvedValue({ ...venta, estado: 'ANULADA' });

    const resultado = await controller.anular('10', { motivo: 'Error de digitación' }, usuario);

    expect(resultado).toEqual({ ...venta, estado: 'ANULADA' });
    expect(serviceMock.anular).toHaveBeenCalledWith(10, 'Error de digitación', 5);
  });
});
