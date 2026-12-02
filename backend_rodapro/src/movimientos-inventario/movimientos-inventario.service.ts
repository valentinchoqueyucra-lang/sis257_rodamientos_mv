import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, Repository } from 'typeorm';
import { AjusteInventarioDto } from './dto/ajuste-inventario.dto';
import { QueryMovimientosDto } from './dto/query-movimientos.dto';
import { MovimientoInventario } from './entities/movimiento-inventario.entity';
import { ReferenciaTipo, TipoMovimiento } from '../common/enums';
import { fechaLocal } from '../common/transformers';
import { Producto } from '../productos/entities/producto.entity';

@Injectable()
export class MovimientosInventarioService {
  constructor(
    @InjectRepository(MovimientoInventario)
    private readonly movimientoRepository: Repository<MovimientoInventario>,
    private readonly dataSource: DataSource,
  ) {}

  /** Ajuste manual de stock con su movimiento, en una transacción. */
  async ajustar(
    ajusteInventarioDto: AjusteInventarioDto,
    idUsuario: number,
  ): Promise<MovimientoInventario> {
    const id = await this.dataSource.transaction(async manager => {
      const producto = await manager.findOne(Producto, {
        where: { id: ajusteInventarioDto.idProducto },
        lock: { mode: 'pessimistic_write' },
      });
      if (!producto) throw new NotFoundException('El producto no existe');

      const anterior = producto.stock;
      const resultante =
        ajusteInventarioDto.tipoMovimiento === TipoMovimiento.ENTRADA
          ? anterior + ajusteInventarioDto.cantidad
          : anterior - ajusteInventarioDto.cantidad;
      if (resultante < 0) {
        throw new BadRequestException(
          `El ajuste dejaría stock negativo (stock actual ${anterior}, salida ${ajusteInventarioDto.cantidad})`,
        );
      }
      producto.stock = resultante;
      await manager.save(producto);

      const movimiento = new MovimientoInventario();
      Object.assign(movimiento, {
        idProducto: producto.id,
        idUsuario,
        tipoMovimiento: ajusteInventarioDto.tipoMovimiento,
        cantidad: ajusteInventarioDto.cantidad,
        referenciaTipo: ReferenciaTipo.AJUSTE,
        referenciaId: producto.id,
        stockAnterior: anterior,
        stockResultante: resultante,
        observacion: ajusteInventarioDto.observacion,
      });
      const guardado = await manager.save(movimiento);
      return guardado.id;
    });
    return this.findOne(id);
  }

  /** Kardex: más recientes primero. */
  async findAll(query: QueryMovimientosDto) {
    const { page = 1, limit = 10, search, idProducto, tipoMovimiento, desde, hasta } = query;
    const skip = (page - 1) * limit;

    const qb = this.movimientoRepository
      .createQueryBuilder('movimientos')
      .innerJoinAndSelect('movimientos.producto', 'producto')
      .innerJoinAndSelect('movimientos.usuario', 'usuario');

    if (idProducto) qb.andWhere('movimientos.idProducto = :idProducto', { idProducto });
    if (tipoMovimiento) {
      qb.andWhere('movimientos.tipoMovimiento = :tipoMovimiento', { tipoMovimiento });
    }
    if (desde) qb.andWhere(`${fechaLocal('movimientos.fecha')} >= :desde`, { desde });
    if (hasta) qb.andWhere(`${fechaLocal('movimientos.fecha')} <= :hasta`, { hasta });

    // Filtro de búsqueda en backend
    if (search && search.trim() !== '') {
      qb.andWhere(
        new Brackets(subQb => {
          subQb
            .where('producto.codigo ILIKE :search', { search: `%${search}%` })
            .orWhere('producto.nombre ILIKE :search', { search: `%${search}%` })
            .orWhere('movimientos.observacion ILIKE :search', { search: `%${search}%` })
            .orWhere('movimientos.referenciaTipo ILIKE :search', { search: `%${search}%` });
        }),
      );
    }

    const [data, total] = await qb
      .orderBy('movimientos.fecha', 'DESC')
      .addOrderBy('movimientos.id', 'DESC')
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

  async findOne(id: number): Promise<MovimientoInventario> {
    const movimiento = await this.movimientoRepository.findOne({
      where: { id },
      relations: { producto: true, usuario: true },
    });
    if (!movimiento) throw new NotFoundException('El movimiento no existe');
    return movimiento;
  }
}
