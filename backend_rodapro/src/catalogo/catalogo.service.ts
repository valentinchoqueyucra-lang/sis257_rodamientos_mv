import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { Categoria } from '../categorias/entities/categoria.entity';
import { Producto } from '../productos/entities/producto.entity';
import { QueryCatalogoDto } from './dto/query-catalogo.dto';

export type Disponibilidad = 'DISPONIBLE' | 'POCO_STOCK' | 'AGOTADO';

@Injectable()
export class CatalogoService {
  constructor(
    @InjectRepository(Producto) private readonly productoRepository: Repository<Producto>,
    @InjectRepository(Categoria) private readonly categoriaRepository: Repository<Categoria>,
  ) {}

  /** Datos de contacto de la tienda (se configuran en el .env). */
  tienda() {
    const env = (clave: string, porDefecto = '') => (process.env[clave] ?? porDefecto).trim();
    const direccion = env('TIENDA_DIRECCION', 'Sucre, Bolivia');
    // Cada tramo del horario va separado por "|" para mostrarlo en líneas.
    const horarios = env('TIENDA_HORARIO')
      .split('|')
      .map(h => h.trim())
      .filter(Boolean);
    const lat = env('TIENDA_LATITUD');
    const lng = env('TIENDA_LONGITUD');
    // Prioridad del mapa embebido: URL de "Insertar un mapa" > coordenadas > dirección.
    const consulta = lat && lng ? `${lat},${lng}` : `${direccion}, Bolivia`;
    const mapaEmbedUrl =
      env('TIENDA_MAPA_EMBED') ||
      `https://maps.google.com/maps?q=${encodeURIComponent(consulta)}&z=16&output=embed`;
    const mapaUrl =
      env('TIENDA_MAPA_URL') ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`;

    return {
      nombre: env('TIENDA_NOMBRE', 'RODAPRO'),
      direccion,
      telefono: env('TIENDA_TELEFONO'),
      whatsapp: env('TIENDA_WHATSAPP'),
      horario: horarios.join(' · '),
      horarios,
      mapaUrl,
      mapaEmbedUrl,
    };
  }

  /** Solo categorías que tienen al menos un producto. */
  async categorias() {
    return this.categoriaRepository
      .createQueryBuilder('categorias')
      .innerJoin('categorias.productos', 'producto', 'producto.estado = true')
      .where('categorias.estado = true')
      .select('categorias.id', 'id')
      .addSelect('categorias.nombre', 'nombre')
      .addSelect('COUNT(producto.id)::int', 'total')
      .groupBy('categorias.id')
      .addGroupBy('categorias.nombre')
      .orderBy('categorias.nombre', 'ASC')
      .getRawMany<{ id: number; nombre: string; total: number }>();
  }

  /**
   * Catálogo público: NO expone precio de compra, stock exacto ni datos de auditoría.
   * Solo informa la disponibilidad (disponible / poco stock / agotado).
   */
  async productos(query: QueryCatalogoDto) {
    const { page = 1, search, idCategoria, soloDisponibles } = query;
    const limit = Math.min(query.limit ?? 10, 60);
    const skip = (page - 1) * limit;

    const qb = this.productoRepository
      .createQueryBuilder('productos')
      .innerJoinAndSelect('productos.categoria', 'categoria')
      .where('productos.estado = true')
      .andWhere('categoria.estado = true');

    if (idCategoria) qb.andWhere('productos.idCategoria = :idCategoria', { idCategoria });
    if (soloDisponibles) qb.andWhere('productos.stock > 0');

    // Filtro de búsqueda en backend
    if (search && search.trim() !== '') {
      const texto = search.trim().slice(0, 80);
      qb.andWhere(
        new Brackets(subQb => {
          subQb
            .where('productos.codigo ILIKE :search', { search: `%${texto}%` })
            .orWhere('productos.nombre ILIKE :search', { search: `%${texto}%` })
            .orWhere('productos.marca ILIKE :search', { search: `%${texto}%` })
            .orWhere('productos.descripcion ILIKE :search', { search: `%${texto}%` })
            .orWhere('categoria.nombre ILIKE :search', { search: `%${texto}%` });
        }),
      );
    }

    const [filas, total] = await qb
      .orderBy('productos.nombre', 'ASC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data: filas.map(p => ({
        id: p.id,
        codigo: p.codigo,
        nombre: p.nombre,
        descripcion: p.descripcion,
        marca: p.marca,
        unidadMedida: p.unidadMedida,
        urlImagen: p.urlImagen,
        precioVenta: p.precioVenta,
        categoria: { id: p.categoria.id, nombre: p.categoria.nombre },
        disponibilidad: this.disponibilidad(p),
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  private disponibilidad(p: Producto): Disponibilidad {
    if (p.stock <= 0) return 'AGOTADO';
    if (p.stock <= p.stockMinimo) return 'POCO_STOCK';
    return 'DISPONIBLE';
  }
}
