import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { QueryProductosDto } from './dto/query-productos.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Producto } from './entities/producto.entity';
import { Brackets, DataSource, Repository } from 'typeorm';
import { ReferenciaTipo, TipoMovimiento } from '../common/enums';
import { MovimientoInventario } from '../movimientos-inventario/entities/movimiento-inventario.entity';

@Injectable()
export class ProductosService {
  constructor(
    @InjectRepository(Producto) private readonly productoRepository: Repository<Producto>,
    private readonly dataSource: DataSource,
  ) {}

  /** Crea el producto y, si trae stock inicial, deja su movimiento en el kardex. */
  async create(createProductoDto: CreateProductoDto, idUsuario: number): Promise<Producto> {
    const existe = await this.productoRepository.findOne({
      where: { codigo: createProductoDto.codigo },
      withDeleted: true,
    });
    if (existe) throw new ConflictException('Ya existe un producto con ese código');

    const id = await this.dataSource.transaction(async manager => {
      const stock = createProductoDto.stock ?? 0;
      const producto = new Producto();
      Object.assign(producto, createProductoDto, { stock });
      const guardado = await manager.save(producto);

      if (stock > 0) {
        const movimiento = new MovimientoInventario();
        Object.assign(movimiento, {
          idProducto: guardado.id,
          idUsuario,
          tipoMovimiento: TipoMovimiento.ENTRADA,
          cantidad: stock,
          referenciaTipo: ReferenciaTipo.STOCK_INICIAL,
          referenciaId: guardado.id,
          stockAnterior: 0,
          stockResultante: stock,
          observacion: 'Stock inicial',
        });
        await manager.save(movimiento);
      }
      return guardado.id;
    });
    return this.findOne(id);
  }

  async findAll(query: QueryProductosDto) {
    const { page = 1, limit = 10, search, idCategoria, estado } = query;
    const skip = (page - 1) * limit;

    const qb = this.productoRepository
      .createQueryBuilder('productos')
      .innerJoinAndSelect('productos.categoria', 'categoria');

    if (idCategoria) qb.andWhere('productos.idCategoria = :idCategoria', { idCategoria });

    if (estado !== undefined) qb.andWhere('productos.estado = :estado', { estado });

    // Filtro de búsqueda en backend
    if (search && search.trim() !== '') {
      qb.andWhere(
        new Brackets(subQb => {
          subQb
            .where('productos.codigo ILIKE :search', { search: `%${search}%` })
            .orWhere('productos.nombre ILIKE :search', { search: `%${search}%` })
            .orWhere('productos.marca ILIKE :search', { search: `%${search}%` })
            .orWhere('categoria.nombre ILIKE :search', { search: `%${search}%` });
        }),
      );
    }

    const [data, total] = await qb
      .orderBy('productos.nombre', 'ASC')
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

  /** Productos con stock menor o igual al stock mínimo. */
  async findStockBajo(): Promise<Producto[]> {
    return this.productoRepository
      .createQueryBuilder('productos')
      .innerJoinAndSelect('productos.categoria', 'categoria')
      .where('productos.stock <= productos.stockMinimo')
      .andWhere('productos.estado = true')
      .orderBy('productos.stock', 'ASC')
      .getMany();
  }

  async findOne(id: number): Promise<Producto> {
    const producto = await this.productoRepository.findOne({
      where: { id },
      relations: { categoria: true },
    });
    if (!producto) throw new NotFoundException('El producto no existe');
    return producto;
  }

  async update(id: number, updateProductoDto: UpdateProductoDto): Promise<Producto> {
    const producto = await this.findOne(id);
    if (updateProductoDto.codigo && updateProductoDto.codigo !== producto.codigo) {
      const existe = await this.productoRepository.findOne({
        where: { codigo: updateProductoDto.codigo },
        withDeleted: true,
      });
      if (existe) throw new ConflictException('Ya existe un producto con ese código');
    }
    Object.assign(producto, updateProductoDto);
    await this.productoRepository.save(producto);
    return this.findOne(id);
  }

  async remove(id: number): Promise<Producto> {
    const producto = await this.findOne(id);
    return this.productoRepository.softRemove(producto);
  }
}
