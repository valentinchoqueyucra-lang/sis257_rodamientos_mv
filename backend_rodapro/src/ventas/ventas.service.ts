import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, In, Repository } from 'typeorm';
import { Cliente } from '../clientes/entities/cliente.entity';
import { EstadoDocumento, ReferenciaTipo, TipoMovimiento } from '../common/enums';
import { fechaLocal, round2 } from '../common/transformers';
import { MovimientoInventario } from '../movimientos-inventario/entities/movimiento-inventario.entity';
import { Pago } from '../pagos/entities/pago.entity';
import { Producto } from '../productos/entities/producto.entity';
import { CreateVentaDto } from './dto/create-venta.dto';
import { QueryVentasDto } from './dto/query-ventas.dto';
import { DetalleVenta } from './entities/detalle-venta.entity';
import { Venta } from './entities/venta.entity';

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta) private readonly ventaRepository: Repository<Venta>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Registra la venta de forma atómica:
   * bloquea productos -> valida stock -> calcula totales -> guarda venta y detalle
   * -> descuenta stock -> registra MovimientoInventario (SALIDA) -> registra Pago.
   * Cualquier error revierte TODO (rollback).
   */
  async create(createVentaDto: CreateVentaDto, idUsuario: number): Promise<Venta> {
    const ids = createVentaDto.detalles.map(d => d.idProducto);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException(
        'Hay productos repetidos en el detalle; unifique las cantidades',
      );
    }

    const ventaId = await this.dataSource.transaction(async manager => {
      if (createVentaDto.idCliente) {
        const cliente = await manager.findOneBy(Cliente, { id: createVentaDto.idCliente });
        if (!cliente) throw new BadRequestException('El cliente no existe');
        if (!cliente.estado) throw new BadRequestException('El cliente está inactivo');
      }

      // Bloqueo pesimista ordenado por id: evita sobreventa y deadlocks entre ventas simultáneas.
      const productos = await manager.find(Producto, {
        where: { id: In(ids) },
        order: { id: 'ASC' },
        lock: { mode: 'pessimistic_write' },
      });
      const porId = new Map(productos.map(p => [p.id, p]));

      let subtotal = 0;
      const lineas = createVentaDto.detalles.map(d => {
        const producto = porId.get(d.idProducto);
        if (!producto) throw new BadRequestException(`El producto #${d.idProducto} no existe`);
        if (!producto.estado) {
          throw new BadRequestException(`El producto "${producto.nombre}" está inactivo`);
        }
        if (producto.stock < d.cantidad) {
          throw new BadRequestException(
            `Stock insuficiente de "${producto.nombre}": disponible ${producto.stock}, solicitado ${d.cantidad}`,
          );
        }
        const bruto = round2(producto.precioVenta * d.cantidad);
        const descuento = round2(d.descuento ?? 0);
        if (descuento > bruto) {
          throw new BadRequestException(
            `El descuento de "${producto.nombre}" (Bs ${descuento}) supera el importe de la línea (Bs ${bruto})`,
          );
        }
        const lineaSubtotal = round2(bruto - descuento);
        subtotal = round2(subtotal + lineaSubtotal);
        return {
          producto,
          cantidad: d.cantidad,
          precioUnitario: producto.precioVenta,
          descuento,
          subtotal: lineaSubtotal,
        };
      });

      const descuentoGlobal = round2(createVentaDto.descuento ?? 0);
      if (descuentoGlobal > subtotal) {
        throw new BadRequestException(
          `El descuento global (Bs ${descuentoGlobal}) supera el subtotal (Bs ${subtotal})`,
        );
      }
      const total = round2(subtotal - descuentoGlobal);

      const venta = new Venta();
      Object.assign(venta, {
        idCliente: createVentaDto.idCliente ?? null,
        idUsuario,
        subtotal,
        descuento: descuentoGlobal,
        total,
        observacion: createVentaDto.observacion ?? null,
        estado: EstadoDocumento.COMPLETADA,
      });
      const ventaGuardada = await manager.save(venta);

      const detalles = lineas.map(l => {
        const detalle = new DetalleVenta();
        Object.assign(detalle, {
          idVenta: ventaGuardada.id,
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
        l.producto.stock = anterior - l.cantidad;
        await manager.save(l.producto);

        const movimiento = new MovimientoInventario();
        Object.assign(movimiento, {
          idProducto: l.producto.id,
          idUsuario,
          tipoMovimiento: TipoMovimiento.SALIDA,
          cantidad: l.cantidad,
          referenciaTipo: ReferenciaTipo.VENTA,
          referenciaId: ventaGuardada.id,
          stockAnterior: anterior,
          stockResultante: l.producto.stock,
          observacion: `Venta #${ventaGuardada.id}`,
        });
        movimientos.push(movimiento);
      }
      await manager.save(movimientos);

      const pago = new Pago();
      Object.assign(pago, {
        idVenta: ventaGuardada.id,
        idUsuario,
        monto: total,
        metodoPago: createVentaDto.metodoPago,
        referencia: createVentaDto.referencia ?? null,
      });
      await manager.save(pago);

      return ventaGuardada.id;
    });

    return this.findOne(ventaId);
  }

  async findAll(query: QueryVentasDto) {
    const { page = 1, limit = 10, search, estado, desde, hasta } = query;
    const skip = (page - 1) * limit;

    const qb = this.ventaRepository
      .createQueryBuilder('ventas')
      .leftJoinAndSelect('ventas.cliente', 'cliente')
      .innerJoinAndSelect('ventas.usuario', 'usuario')
      .leftJoinAndSelect('ventas.pagos', 'pagos');

    if (estado) qb.andWhere('ventas.estado = :estado', { estado });
    if (desde) qb.andWhere(`${fechaLocal('ventas.fecha')} >= :desde`, { desde });
    if (hasta) qb.andWhere(`${fechaLocal('ventas.fecha')} <= :hasta`, { hasta });

    // Filtro de búsqueda en backend
    if (search && search.trim() !== '') {
      qb.andWhere(
        new Brackets(subQb => {
          subQb
            .where('CAST(ventas.id AS TEXT) ILIKE :search', { search: `%${search}%` })
            .orWhere('cliente.nombre ILIKE :search', { search: `%${search}%` })
            .orWhere('cliente.apellido ILIKE :search', { search: `%${search}%` })
            .orWhere('cliente.ciNit ILIKE :search', { search: `%${search}%` })
            .orWhere('usuario.nombreCompleto ILIKE :search', { search: `%${search}%` });
        }),
      );
    }

    const [data, total] = await qb
      .orderBy('ventas.fecha', 'DESC')
      .addOrderBy('ventas.id', 'DESC')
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

  async findOne(id: number): Promise<Venta> {
    const venta = await this.ventaRepository.findOne({
      where: { id },
      relations: { cliente: true, usuario: true, detalles: { producto: true }, pagos: true },
      order: { detalles: { id: 'ASC' } },
    });
    if (!venta) throw new NotFoundException(`La venta #${id} no existe`);
    return venta;
  }

  /** Anula la venta: devuelve el stock, registra el movimiento inverso y anula sus pagos. */
  async anular(id: number, motivo: string, idUsuario: number): Promise<Venta> {
    await this.dataSource.transaction(async manager => {
      const venta = await manager.findOne(Venta, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!venta) throw new NotFoundException(`La venta #${id} no existe`);
      if (venta.estado === EstadoDocumento.ANULADA) {
        throw new BadRequestException('La venta ya está anulada');
      }

      const detalles = await manager.find(DetalleVenta, {
        where: { idVenta: id },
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
        const anterior = producto.stock;
        producto.stock = anterior + d.cantidad;
        await manager.save(producto);

        const movimiento = new MovimientoInventario();
        Object.assign(movimiento, {
          idProducto: producto.id,
          idUsuario,
          tipoMovimiento: TipoMovimiento.ENTRADA,
          cantidad: d.cantidad,
          referenciaTipo: ReferenciaTipo.ANULACION_VENTA,
          referenciaId: venta.id,
          stockAnterior: anterior,
          stockResultante: producto.stock,
          observacion: `Anulación de venta #${venta.id}: ${motivo}`.slice(0, 255),
        });
        movimientos.push(movimiento);
      }
      await manager.save(movimientos);

      const pagos = await manager.find(Pago, { where: { idVenta: id } });
      pagos.forEach(pago => (pago.anulado = true));
      await manager.save(pagos);

      venta.estado = EstadoDocumento.ANULADA;
      venta.motivoAnulacion = motivo;
      await manager.save(venta);
    });
    return this.findOne(id);
  }
}
