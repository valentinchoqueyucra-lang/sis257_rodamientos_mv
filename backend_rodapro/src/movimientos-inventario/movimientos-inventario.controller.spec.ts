import { Test, TestingModule } from '@nestjs/testing';
import { MovimientosInventarioController } from './movimientos-inventario.controller';
import { MovimientosInventarioService } from './movimientos-inventario.service';
import { TipoMovimiento } from '../common/enums';
import { Usuario } from '../usuarios/entities/usuario.entity';

describe('MovimientosInventarioController', () => {
  let controller: MovimientosInventarioController;

  const movimiento = { id: 5, idProducto: 1, cantidad: 3 };
  const usuario = { id: 4 } as Usuario;

  const serviceMock = {
    ajustar: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [MovimientosInventarioController],
      providers: [{ provide: MovimientosInventarioService, useValue: serviceMock }],
    }).compile();

    controller = module.get<MovimientosInventarioController>(MovimientosInventarioController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe registrar un ajuste de inventario con el usuario actual', async () => {
    const dto = {
      idProducto: 1,
      tipoMovimiento: TipoMovimiento.ENTRADA,
      cantidad: 3,
      observacion: 'Conteo físico',
    };
    serviceMock.ajustar.mockResolvedValue(movimiento);

    const resultado = await controller.ajustar(dto, usuario);

    expect(resultado).toEqual(movimiento);
    expect(serviceMock.ajustar).toHaveBeenCalledWith(dto, 4);
  });

  it('debe listar el kardex con los filtros recibidos', async () => {
    const query = { page: 1, limit: 10 };
    const respuesta = { data: [movimiento], total: 1, page: 1, limit: 10, totalPages: 1 };
    serviceMock.findAll.mockResolvedValue(respuesta);

    const resultado = await controller.findAll(query);

    expect(resultado).toEqual(respuesta);
    expect(serviceMock.findAll).toHaveBeenCalledWith(query);
  });

  it('debe obtener un movimiento convirtiendo el id a número', async () => {
    serviceMock.findOne.mockResolvedValue(movimiento);

    const resultado = await controller.findOne('5');

    expect(resultado).toEqual(movimiento);
    expect(serviceMock.findOne).toHaveBeenCalledWith(5);
  });
});
