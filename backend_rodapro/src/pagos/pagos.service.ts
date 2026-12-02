import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { Pago } from './entities/pago.entity';
import { QueryPagosDto } from './dto/query-pagos.dto';
import { fechaLocal } from '../common/transformers';

@Injectable()
export class PagosService {
  constructor(@InjectRepository(Pago) private readonly pagoRepository: Repository<Pago>) {}

  async findAll(query: QueryPagosDto) {
    const { page = 1, limit = 10, search, metodoPago, tipo, desde, hasta } = query;
    const skip = (page - 1) * limit;

    const qb = this.pagoRepository
      .createQueryBuilder('pagos')
      .innerJoinAndSelect('pagos.usuario', 'usuario');

    if (tipo === 'VENTA') qb.andWhere('pagos.idVenta IS NOT NULL');
    if (tipo === 'COMPRA') qb.andWhere('pagos.idCompra IS NOT NULL');
    if (metodoPago) qb.andWhere('pagos.metodoPago = :metodoPago', { metodoPago });
    if (desde) qb.andWhere(`${fechaLocal('pagos.fecha')} >= :desde`, { desde });
    if (hasta) qb.andWhere(`${fechaLocal('pagos.fecha')} <= :hasta`, { hasta });

    // Filtro de búsqueda en backend
    if (search && search.trim() !== '') {
      qb.andWhere(
        new Brackets(subQb => {
          subQb
            .where('pagos.referencia ILIKE :search', { search: `%${search}%` })
            .orWhere('usuario.nombreCompleto ILIKE :search', { search: `%${search}%` })
            .orWhere('CAST(pagos.idVenta AS TEXT) ILIKE :search', { search: `%${search}%` })
            .orWhere('CAST(pagos.idCompra AS TEXT) ILIKE :search', { search: `%${search}%` });
        }),
      );
    }

    const [data, total] = await qb
      .orderBy('pagos.fecha', 'DESC')
      .addOrderBy('pagos.id', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number): Promise<Pago> {
    const pago = await this.pagoRepository.findOne({
      where: { id },
      relations: { usuario: true },
    });
    if (!pago) throw new NotFoundException('El pago no existe');
    return pago;
  }
}
