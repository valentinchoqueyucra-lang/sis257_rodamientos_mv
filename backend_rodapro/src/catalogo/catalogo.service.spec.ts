import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CatalogoService } from './catalogo.service';
import { Producto } from '../productos/entities/producto.entity';
import { Categoria } from '../categorias/entities/categoria.entity';
import { createQueryBuilderMock, createRepositoryMock } from '../common/testing/mocks';

describe('CatalogoService', () => {
  let service: CatalogoService;

  const entorno = { ...process.env };

  const categoria = { id: 2, nombre: 'Frenos' };

  const crearProducto = (datos: Partial<Producto> = {}) =>
    ({
      id: 1,
      codigo: 'FRE-001',
      nombre: 'Pastillas de freno',
      descripcion: 'Toyota Hilux',
      marca: 'Brembo',
      unidadMedida: 'JUEGO',
      urlImagen: 'https://ejemplo.com/pastillas.png',
      precioCompra: 165,
      precioVenta: 240,
      stock: 10,
      stockMinimo: 5,
      categoria,
      ...datos,
    }) as unknown as Producto;

  const productoRepositoryMock = createRepositoryMock();
  const categoriaRepositoryMock = createRepositoryMock();

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env = { ...entorno };
    delete process.env.TIENDA_HORARIO;
    delete process.env.TIENDA_LATITUD;
    delete process.env.TIENDA_LONGITUD;
    delete process.env.TIENDA_MAPA_EMBED;
    delete process.env.TIENDA_MAPA_URL;
    delete process.env.TIENDA_DIRECCION;
    delete process.env.TIENDA_NOMBRE;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatalogoService,
        { provide: getRepositoryToken(Producto), useValue: productoRepositoryMock },
        { provide: getRepositoryToken(Categoria), useValue: categoriaRepositoryMock },
      ],
    }).compile();

    service = module.get<CatalogoService>(CatalogoService);
  });

  afterAll(() => {
    process.env = entorno;
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('tienda', () => {
    it('debe separar el horario por tramos', () => {
      process.env.TIENDA_HORARIO = 'Lunes a viernes: 9:00 a 18:00|Domingo: cerrado';

      const tienda = service.tienda();

      expect(tienda.horarios).toEqual(['Lunes a viernes: 9:00 a 18:00', 'Domingo: cerrado']);
      expect(tienda.horario).toBe('Lunes a viernes: 9:00 a 18:00 · Domingo: cerrado');
    });

    it('debe usar valores por defecto cuando no hay configuración', () => {
      const tienda = service.tienda();

      expect(tienda.nombre).toBe('RODAPRO');
      expect(tienda.direccion).toBe('Sucre, Bolivia');
      expect(tienda.horarios).toEqual([]);
      expect(tienda.mapaEmbedUrl).toContain('output=embed');
    });

    it('debe usar las coordenadas para el mapa cuando se configuran', () => {
      process.env.TIENDA_LATITUD = '-19.03';
      process.env.TIENDA_LONGITUD = '-65.26';

      const tienda = service.tienda();

      expect(tienda.mapaEmbedUrl).toContain(encodeURIComponent('-19.03,-65.26'));
      expect(tienda.mapaUrl).toContain(encodeURIComponent('-19.03,-65.26'));
    });

    it('debe priorizar las URL de mapa configuradas', () => {
      process.env.TIENDA_MAPA_EMBED = 'https://maps.example/embed';
      process.env.TIENDA_MAPA_URL = 'https://maps.example/ver';

      const tienda = service.tienda();

      expect(tienda.mapaEmbedUrl).toBe('https://maps.example/embed');
      expect(tienda.mapaUrl).toBe('https://maps.example/ver');
    });

    it('debe exponer el WhatsApp configurado', () => {
      process.env.TIENDA_WHATSAPP = '75776595';

      expect(service.tienda().whatsapp).toBe('75776595');
    });
  });

  describe('categorias', () => {
    it('debe retornar solo categorías activas con productos activos', async () => {
      const qb = createQueryBuilderMock();
      qb.getRawMany.mockResolvedValue([{ id: 2, nombre: 'Frenos', total: 4 }]);
      categoriaRepositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.categorias();

      expect(resultado).toEqual([{ id: 2, nombre: 'Frenos', total: 4 }]);
      expect(qb.innerJoin).toHaveBeenCalledWith(
        'categorias.productos',
        'producto',
        'producto.estado = true',
      );
      expect(qb.where).toHaveBeenCalledWith('categorias.estado = true');
    });
  });

  describe('productos', () => {
    it('debe retornar productos paginados sin exponer precio de compra ni stock exacto', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[crearProducto()], 25]);
      productoRepositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.productos({ page: 2, limit: 10 });

      expect(resultado.total).toBe(25);
      expect(resultado.page).toBe(2);
      expect(resultado.totalPages).toBe(3);
      expect(qb.skip).toHaveBeenCalledWith(10);

      const item = resultado.data[0];
      expect(item).toMatchObject({
        id: 1,
        codigo: 'FRE-001',
        nombre: 'Pastillas de freno',
        urlImagen: 'https://ejemplo.com/pastillas.png',
        precioVenta: 240,
        categoria: { id: 2, nombre: 'Frenos' },
        disponibilidad: 'DISPONIBLE',
      });
      expect(item).not.toHaveProperty('precioCompra');
      expect(item).not.toHaveProperty('stock');
      expect(item).not.toHaveProperty('stockMinimo');
    });

    it('debe mostrar solo productos activos de categorías activas', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      productoRepositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.productos({} as never);

      expect(qb.where).toHaveBeenCalledWith('productos.estado = true');
      expect(qb.andWhere).toHaveBeenCalledWith('categoria.estado = true');
    });

    it('debe calcular la disponibilidad según el stock', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([
        [
          crearProducto({ id: 1, stock: 10 }),
          crearProducto({ id: 2, stock: 3, stockMinimo: 5 }),
          crearProducto({ id: 3, stock: 0 }),
        ],
        3,
      ]);
      productoRepositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.productos({} as never);

      expect(resultado.data.map(p => p.disponibilidad)).toEqual([
        'DISPONIBLE',
        'POCO_STOCK',
        'AGOTADO',
      ]);
    });

    it('debe filtrar por categoría, solo disponibles y búsqueda', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      productoRepositoryMock.createQueryBuilder.mockReturnValue(qb);

      await service.productos({
        idCategoria: 2,
        soloDisponibles: true,
        search: ' freno ',
      } as never);

      expect(qb.andWhere).toHaveBeenCalledWith('productos.idCategoria = :idCategoria', {
        idCategoria: 2,
      });
      expect(qb.andWhere).toHaveBeenCalledWith('productos.stock > 0');
      // estado de categoría + idCategoria + solo disponibles + búsqueda
      expect(qb.andWhere).toHaveBeenCalledTimes(4);
    });

    it('debe limitar la cantidad por página a 60 registros', async () => {
      const qb = createQueryBuilderMock();
      qb.getManyAndCount.mockResolvedValue([[], 0]);
      productoRepositoryMock.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.productos({ limit: 500 } as never);

      expect(resultado.limit).toBe(60);
      expect(qb.take).toHaveBeenCalledWith(60);
    });
  });
});
