import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ProveedoresService } from './proveedores.service';
import { Proveedor } from './entities/proveedor.entity';
import { createQueryBuilderMock, createRepositoryMock } from '../common/testing/mocks';

describe('ProveedoresService', () => {
  let service: ProveedoresService;

  const proveedor = {
    id: 1,
    nombreEmpresa: 'Importadora Andina',
    nit: '1023456021',
    telefono: '4-6451122',
    direccion: 'Sucre',
    email: 'ventas@andina.example',
    estado: true,
  };

  const repositoryMock = createRepositoryMock();
  const queryBuilderMock = createQueryBuilderMock();

  beforeEach(async () => {
    jest.clearAllMocks();
    repositoryMock.createQueryBuilder.mockReturnValue(queryBuilderMock);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProveedoresService,
        { provide: getRepositoryToken(Proveedor), useValue: repositoryMock },
      ],
    }).compile();

    service = module.get<ProveedoresService>(ProveedoresService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('debe crear un proveedor nuevo', async () => {
      repositoryMock.findOne.mockResolvedValue(null);
      repositoryMock.save.mockResolvedValue(proveedor);

      const resultado = await service.create({
        nombreEmpresa: 'Importadora Andina',
        nit: '1023456021',
        telefono: '4-6451122',
      });

      expect(resultado).toEqual(proveedor);
      expect(repositoryMock.save).toHaveBeenCalled();
    });

    it('debe buscar duplicados incluyendo los registros eliminados', async () => {
      repositoryMock.findOne.mockResolvedValue(null);
      repositoryMock.save.mockResolvedValue(proveedor);

      await service.create({
        nombreEmpresa: 'Importadora Andina',
        nit: '1023456021',
        telefono: '4-6451122',
      });

      expect(repositoryMock.findOne).toHaveBeenCalledWith({
        where: { nit: '1023456021' },
        withDeleted: true,
      });
    });

    it('debe lanzar ConflictException si ya existe', async () => {
      repositoryMock.findOne.mockResolvedValue(proveedor);

      await expect(
        service.create({
          nombreEmpresa: 'Importadora Andina',
          nit: '1023456021',
          telefono: '4-6451122',
        }),
      ).rejects.toThrow(ConflictException);
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('debe retornar la lista paginada', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[proveedor], 1]);

      const resultado = await service.findAll({ page: 1, limit: 10 });

      expect(resultado).toEqual({ data: [proveedor], total: 1, page: 1, limit: 10, totalPages: 1 });
      expect(queryBuilderMock.skip).toHaveBeenCalledWith(0);
      expect(queryBuilderMock.take).toHaveBeenCalledWith(10);
    });

    it('debe calcular el desplazamiento y el total de páginas', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[proveedor], 25]);

      const resultado = await service.findAll({ page: 3, limit: 10 });

      expect(queryBuilderMock.skip).toHaveBeenCalledWith(20);
      expect(resultado.totalPages).toBe(3);
    });

    it('debe usar valores por defecto de paginación', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[], 0]);

      const resultado = await service.findAll({});

      expect(resultado.page).toBe(1);
      expect(resultado.limit).toBe(10);
    });

    it('debe aplicar el filtro de búsqueda', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[proveedor], 1]);

      await service.findAll({ page: 1, limit: 10, search: 'Andina' });

      expect(queryBuilderMock.andWhere).toHaveBeenCalled();
    });

    it('no debe filtrar si la búsqueda está vacía ni se indica estado', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[proveedor], 1]);

      await service.findAll({ page: 1, limit: 10, search: '   ' });

      expect(queryBuilderMock.andWhere).not.toHaveBeenCalled();
    });

    it('debe filtrar por estado cuando se indica', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ page: 1, limit: 10, estado: false });

      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith('proveedores.estado = :estado', {
        estado: false,
      });
    });
  });

  describe('findOne', () => {
    it('debe retornar un proveedor por su id', async () => {
      repositoryMock.findOneBy.mockResolvedValue(proveedor);

      const resultado = await service.findOne(1);

      expect(resultado).toEqual(proveedor);
      expect(repositoryMock.findOneBy).toHaveBeenCalledWith({ id: 1 });
    });

    it('debe lanzar NotFoundException si no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('debe actualizar un proveedor', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...proveedor });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      const resultado = await service.update(1, { nombreEmpresa: 'Importadora Andina S.R.L.' });

      expect(resultado.nombreEmpresa).toBe('Importadora Andina S.R.L.');
    });

    it('debe permitir desactivar el registro', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...proveedor });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      const resultado = await service.update(1, { estado: false });

      expect(resultado.estado).toBe(false);
    });

    it('no debe validar duplicados si el nit no cambia', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...proveedor });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      await service.update(1, { nit: '1023456021' });

      expect(repositoryMock.findOne).not.toHaveBeenCalled();
    });

    it('debe lanzar ConflictException si el nuevo nit ya existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...proveedor });
      repositoryMock.findOne.mockResolvedValue({ id: 2, nit: '1098765013' });

      await expect(service.update(1, { nit: '1098765013' })).rejects.toThrow(ConflictException);
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(
        service.update(99, { nombreEmpresa: 'Importadora Andina S.R.L.' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('debe eliminar el registro (borrado lógico)', async () => {
      repositoryMock.findOneBy.mockResolvedValue(proveedor);
      repositoryMock.softRemove.mockResolvedValue(proveedor);

      const resultado = await service.remove(1);

      expect(resultado).toEqual(proveedor);
      expect(repositoryMock.softRemove).toHaveBeenCalledWith(proveedor);
    });

    it('debe lanzar NotFoundException si no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
    });
  });
});
