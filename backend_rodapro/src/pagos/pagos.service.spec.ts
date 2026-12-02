import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { PagosService } from './pagos.service';
import { Pago } from './entities/pago.entity';
import { MetodoPago } from '../common/enums';
import { createQueryBuilderMock, createRepositoryMock } from '../common/testing/mocks';

describe('PagosService', () => {
  let service: PagosService;

  const pago = {
    id: 1,
    idVenta: 10,
    monto: 190,
    metodoPago: MetodoPago.EFECTIVO,
    anulado: false,
  } as Pago;

  const repositoryMock = createRepositoryMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [PagosService, { provide: getRepositoryToken(Pago), useValue: repositoryMock }],
    }).compile();

    service = module.get<PagosService>(PagosService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('debe retornar la lista paginada de pagos', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[pago], 15]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.findAll({ page: 2, limit: 10 });

      expect(resultado).toEqual({ data: [pago], total: 15, page: 2, limit: 10, totalPages: 2 });
      expect(qb.skip).toHaveBeenCalledWith(10);
    });

    it('debe filtrar los pagos de ventas', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({ tipo: 'VENTA' } as never);

      expect(qb.andWhere).toHaveBeenCalledWith('pagos.idVenta IS NOT NULL');
    });

    it('debe filtrar los pagos de compras', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({ tipo: 'COMPRA' } as never);

      expect(qb.andWhere).toHaveBeenCalledWith('pagos.idCompra IS NOT NULL');
    });

    it('debe aplicar los filtros de método de pago, fechas y búsqueda', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      repositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.findAll({
        metodoPago: MetodoPago.QR,
        desde: '2026-01-01',
        hasta: '2026-01-31',
        search: 'QR-',
      } as never);

      expect(qb.andWhere).toHaveBeenCalledWith('pagos.metodoPago = :metodoPago', {
        metodoPago: MetodoPago.QR,
      });
      // método + desde + hasta + búsqueda
      expect(qb.andWhere).toHaveBeenCalledTimes(4);
    });
  });

  describe('findOne', () => {
    it('debe retornar un pago por su id', async () => {
      repositoryMock.findOne.mockResolvedValue(pago);

      const resultado = await service.findOne(1);

      expect(resultado).toEqual(pago);
      expect(repositoryMock.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: { usuario: true },
      });
    });

    it('debe lanzar NotFoundException si el pago no existe', async () => {
      repositoryMock.findOne.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });
});
