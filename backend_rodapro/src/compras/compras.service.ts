import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, In, Repository } from 'typeorm';
import { EstadoDocumento, ReferenciaTipo, TipoMovimiento } from '../common/enums';
import { fechaLocal, round2 } from '../common/transformers';
import { MovimientoInventario } from '../movimientos-inventario/entities/movimiento-inventario.entity';
import { Pago } from '../pagos/entities/pago.entity';
import { Producto } from '../productos/entities/producto.entity';
import { Proveedor } from '../proveedores/entities/proveedor.entity';
import { CreateCompraDto } from './dto/create-compra.dto';
import { QueryComprasDto } from './dto/query-compras.dto';
import { Compra } from './entities/compra.entity';
import { DetalleCompra } from './entities/detalle-compra.entity';

@Injectable()
export class ComprasService {
  constructor(
    @InjectRepository(Compra) private readonly compraRepository: Repository<Compra>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Registra la compra de forma atómica: guarda compra y detalle, suma stock,
   * actualiza el precio de compra del producto, registra el movimiento (ENTRADA) y el pago.
   */
  async create(createCompraDto: CreateCompraDto, idUsuario: number): Promise<Compra> {
    const ids = createCompraDto.detalles.map(d => d.idProducto);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException(
        'Hay productos repetidos en el detalle; unifique las cantidades',
      );
    }

    const compraId = await this.dataSource.transaction(async manager => {
      const proveedor = await manager.findOneBy(Proveedor, { id: createCompraDto.idProveedor });
      if (!proveedor) throw new BadRequestException('El proveedor no existe');
      if (!proveedor.estado) throw new BadRequestException('El proveedor está inactivo');

      const productos = await manager.find(Producto, {
        where: { id: In(ids) },
        order: { id: 'ASC' },
        lock: { mode: 'pessimistic_write' },
      });
      const porId = new Map(productos.map(p => [p.id, p]));

      let subtotal = 0;
      const lineas = createCompraDto.detalles.map(d => {
        const producto = porId.get(d.idProducto);
        if (!producto) throw new BadRequestException(`El producto #${d.idProducto} no existe`);
        if (!producto.estado) {
          throw new BadRequestException(`El producto "${producto.nombre}" está inactivo`);
        }
        const bruto = round2(d.precioUnitario * d.cantidad);
        const descuento = round2(d.descuento ?? 0);
        if (descuento > bruto) {
          throw new BadRequestException(
            `El descuento de "${producto.nombre}" supera el importe de la línea`,
          );
        }
        const lineaSubtotal = round2(bruto - descuento);
        subtotal = round2(subtotal + lineaSubtotal);
        return {
          producto,
          cantidad: d.cantidad,
          precioUnitario: d.precioUnitario,
          descuento,
          subtotal: lineaSubtotal,
        };
      });

      const descuentoGlobal = round2(createCompraDto.descuento ?? 0);
      if (descuentoGlobal > subtotal) {
        throw new BadRequestException('El descuento global supera el subtotal');
      }
      const total = round2(subtotal - descuentoGlobal);

      const compra = new Compra();
      Object.assign(compra, {
        idProveedor: createCompraDto.idProveedor,
        idUsuario,
        subtotal,
        descuento: descuentoGlobal,
        total,
        observacion: createCompraDto.observacion ?? null,
        estado: EstadoDocumento.COMPLETADA,
      });
      const compraGuardada = await manager.save(compra);

      const detalles = lineas.map(l => {
        const detalle = new DetalleCompra();
        Object.assign(detalle, {
          idCompra: compraGuardada.id,
          idProducto: l.producto.id,
          cantidad: l.cantidad,
          precioUnitario: l.precioUnitario,
          descuento: l.descuento,
          subtotal: l.subtotal,
        });
        return detalle;
      });
      await manager.save(detalles);

      const movimientos: MovimientoInventario[] = [];
      for (const l of lineas) {
        const anterior = l.producto.stock;
        l.producto.stock = anterior + l.cantidad;
        l.producto.precioCompra = l.precioUnitario; // último costo de compra
        await manager.save(l.producto);

        const movimiento = new MovimientoInventario();
        Object.assign(movimiento, {
          idProducto: l.producto.id,
          idUsuario,
          tipoMovimiento: TipoMovimiento.ENTRADA,
          cantidad: l.cantidad,
          referenciaTipo: ReferenciaTipo.COMPRA,
          referenciaId: compraGuardada.id,
          stockAnterior: anterior,
          stockResultante: l.producto.stock,
          observacion: `Compra #${compraGuardada.id}`,
        });
        movimientos.push(movimiento);
      }
      await manager.save(movimientos);

      const pago = new Pago();
      Object.assign(pago, {
        idCompra: compraGuardada.id,
        idUsuario,
        monto: total,
        metodoPago: createCompraDto.metodoPago,
        referencia: createCompraDto.referencia ?? null,
      });
      await manager.save(pago);

      return compraGuardada.id;
    });

    return this.findOne(compraId);
  }

  async findAll(query: QueryComprasDto) {
    const { page = 1, limit = 10, search, estado, desde, hasta } = query;
    const skip = (page - 1) * limit;

    const qb = this.compraRepository
      .createQueryBuilder('compras')
      .innerJoinAndSelect('compras.proveedor', 'proveedor')
      .innerJoinAndSelect('compras.usuario', 'usuario')
      .leftJoinAndSelect('compras.pagos', 'pagos');

    if (estado) qb.andWhere('compras.estado = :estado', { estado });
    if (desde) qb.andWhere(`${fechaLocal('compras.fecha')} >= :desde`, { desde });
    if (hasta) qb.andWhere(`${fechaLocal('compras.fecha')} <= :hasta`, { hasta });

    // Filtro de búsqueda en backend
    if (search && search.trim() !== '') {
      qb.andWhere(
        new Brackets(subQb => {
          subQb
            .where('CAST(compras.id AS TEXT) ILIKE :search', { search: `%${search}%` })
            .orWhere('proveedor.nombreEmpresa ILIKE :search', { search: `%${search}%` })
            .orWhere('proveedor.nit ILIKE :search', { search: `%${search}%` })
            .orWhere('usuario.nombreCompleto ILIKE :search', { search: `%${search}%` });
        }),
      );
    }

    const [data, total] = await qb
      .orderBy('compras.fecha', 'DESC')
      .addOrderBy('compras.id', 'DESC')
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

  async findOne(id: number): Promise<Compra> {
    const compra = await this.compraRepository.findOne({
      where: { id },
      relations: { proveedor: true, usuario: true, detalles: { producto: true }, pagos: true },
      order: { detalles: { id: 'ASC' } },
    });
    if (!compra) throw new NotFoundException(`La compra #${id} no existe`);
    return compra;
  }

  /** Anula la compra: descuenta el stock ingresado (si aún alcanza) y registra el movimiento inverso. */
  async anular(id: number, motivo: string, idUsuario: number): Promise<Compra> {
    await this.dataSource.transaction(async manager => {
      const compra = await manager.findOne(Compra, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!compra) throw new NotFoundException(`La compra #${id} no existe`);
      if (compra.estado === EstadoDocumento.ANULADA) {
        throw new BadRequestException('La compra ya está anulada');
      }

      const detalles = await manager.find(DetalleCompra, {
        where: { idCompra: id },
        order: { idProducto: 'ASC' },
      });
      const productos = await manager.find(Producto, {
        where: { id: In(detalles.map(d => d.idProducto)) },
        order: { id: 'ASC' },
        lock: { mode: 'pessimistic_write' },
        withDeleted: true,
      });
      const porId = new Map(productos.map(p => [p.id, p]));

      const movimientos: MovimientoInventario[] = [];
      for (const d of detalles) {
        const producto = porId.get(d.idProducto);
        if (!producto) throw new BadRequestException(`El producto #${d.idProducto} no existe`);
        if (producto.stock < d.cantidad) {
          throw new BadRequestException(
            `No se puede anular: "${producto.nombre}" tiene stock ${producto.stock} y la compra ingresó ${d.cantidad} (parte ya se vendió)`,
          );
        }
        const anterior = producto.stock;
        producto.stock = anterior - d.cantidad;
        await manager.save(producto);

        const movimiento = new MovimientoInventario();
        Object.assign(movimiento, {
          idProducto: producto.id,
          idUsuario,
          tipoMovimiento: TipoMovimiento.SALIDA,
          cantidad: d.cantidad,
          referenciaTipo: ReferenciaTipo.ANULACION_COMPRA,
          referenciaId: compra.id,
          stockAnterior: anterior,
          stockResultante: producto.stock,
          observacion: `Anulación de compra #${compra.id}: ${motivo}`.slice(0, 255),
        });
        movimientos.push(movimiento);
      }
      await manager.save(movimientos);

      const pagos = await manager.find(Pago, { where: { idCompra: id } });
      pagos.forEach(pago => (pago.anulado = true));
      await manager.save(pagos);

      compra.estado = EstadoDocumento.ANULADA;
      compra.motivoAnulacion = motivo;
      await manager.save(compra);
    });
    return this.findOne(id);
  }
}
