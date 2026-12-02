import { Test, TestingModule } from '@nestjs/testing';
import { ReportesController } from './reportes.controller';
import { ReportesService } from './reportes.service';

describe('ReportesController', () => {
  let controller: ReportesController;

  const serviceMock = { resumen: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportesController],
      providers: [{ provide: ReportesService, useValue: serviceMock }],
    }).compile();

    controller = module.get<ReportesController>(ReportesController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe retornar el resumen del tablero', async () => {
    const resumen = { ventasHoy: { total: 500, cantidad: 3 }, stockBajo: 3 };
    serviceMock.resumen.mockResolvedValue(resumen);

    const resultado = await controller.resumen();

    expect(resultado).toEqual(resumen);
    expect(serviceMock.resumen).toHaveBeenCalledTimes(1);
  });
});
