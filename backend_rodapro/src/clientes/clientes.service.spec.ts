import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ClientesService } from './clientes.service';
import { Cliente } from './entities/cliente.entity';
import { createQueryBuilderMock, createRepositoryMock } from '../common/testing/mocks';

describe('ClientesService', () => {
  let service: ClientesService;

  const cliente = {
    id: 1,
    nombre: 'Juan',
    apellido: 'Mamani',
    tipoDocumento: 'CI',
    ciNit: '4567890',
    telefono: '71234567',
    direccion: 'Sucre',
    estado: true,
  };

  const repositoryMock = createRepositoryMock();
  const queryBuilderMock = createQueryBuilderMock();

  beforeEach(async () => {
    jest.clearAllMocks();
    repositoryMock.createQueryBuilder.mockReturnValue(queryBuilderMock);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientesService,
        { provide: getRepositoryToken(Cliente), useValue: repositoryMock },
      ],
    }).compile();

    service = module.get<ClientesService>(ClientesService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('debe crear un cliente nuevo', async () => {
      repositoryMock.findOne.mockResolvedValue(null);
      repositoryMock.save.mockResolvedValue(cliente);

      const resultado = await service.create({
        nombre: 'Juan',
        apellido: 'Mamani',
        tipoDocumento: 'CI',
        ciNit: '4567890',
        telefono: '71234567',
      });

      expect(resultado).toEqual(cliente);
      expect(repositoryMock.save).toHaveBeenCalled();
    });

    it('debe buscar duplicados incluyendo los registros eliminados', async () => {
      repositoryMock.findOne.mockResolvedValue(null);
      repositoryMock.save.mockResolvedValue(cliente);

      await service.create({
        nombre: 'Juan',
        apellido: 'Mamani',
        tipoDocumento: 'CI',
        ciNit: '4567890',
        telefono: '71234567',
      });

      expect(repositoryMock.findOne).toHaveBeenCalledWith({
        where: { ciNit: '4567890' },
        withDeleted: true,
      });
    });

    it('debe lanzar ConflictException si ya existe', async () => {
      repositoryMock.findOne.mockResolvedValue(cliente);

      await expect(
        service.create({
          nombre: 'Juan',
          apellido: 'Mamani',
          tipoDocumento: 'CI',
          ciNit: '4567890',
          telefono: '71234567',
        }),
      ).rejects.toThrow(ConflictException);
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('debe retornar la lista paginada', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[cliente], 1]);

      const resultado = await service.findAll({ page: 1, limit: 10 });

      expect(resultado).toEqual({ data: [cliente], total: 1, page: 1, limit: 10, totalPages: 1 });
      expect(queryBuilderMock.skip).toHaveBeenCalledWith(0);
      expect(queryBuilderMock.take).toHaveBeenCalledWith(10);
    });

    it('debe calcular el desplazamiento y el total de páginas', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[cliente], 25]);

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
      queryBuilderMock.getManyAndCount.mockResolvedValue([[cliente], 1]);

      await service.findAll({ page: 1, limit: 10, search: 'Mamani' });

      expect(queryBuilderMock.andWhere).toHaveBeenCalled();
    });

    it('no debe filtrar si la búsqueda está vacía ni se indica estado', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[cliente], 1]);

      await service.findAll({ page: 1, limit: 10, search: '   ' });

      expect(queryBuilderMock.andWhere).not.toHaveBeenCalled();
    });

    it('debe filtrar por estado cuando se indica', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ page: 1, limit: 10, estado: false });

      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith('clientes.estado = :estado', {
        estado: false,
      });
    });
  });

  describe('findOne', () => {
    it('debe retornar un cliente por su id', async () => {
      repositoryMock.findOneBy.mockResolvedValue(cliente);

      const resultado = await service.findOne(1);

      expect(resultado).toEqual(cliente);
      expect(repositoryMock.findOneBy).toHaveBeenCalledWith({ id: 1 });
    });

    it('debe lanzar NotFoundException si no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('debe actualizar un cliente', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...cliente });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      const resultado = await service.update(1, { nombre: 'Juan Carlos' });

      expect(resultado.nombre).toBe('Juan Carlos');
    });

    it('debe permitir desactivar el registro', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...cliente });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      const resultado = await service.update(1, { estado: false });

      expect(resultado.estado).toBe(false);
    });

    it('no debe validar duplicados si el ciNit no cambia', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...cliente });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      await service.update(1, { ciNit: '4567890' });

      expect(repositoryMock.findOne).not.toHaveBeenCalled();
    });

    it('debe lanzar ConflictException si el nuevo ciNit ya existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...cliente });
      repositoryMock.findOne.mockResolvedValue({ id: 2, ciNit: '7654321' });

      await expect(service.update(1, { ciNit: '7654321' })).rejects.toThrow(ConflictException);
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.update(99, { nombre: 'Juan Carlos' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('debe eliminar el registro (borrado lógico)', async () => {
      repositoryMock.findOneBy.mockResolvedValue(cliente);
      repositoryMock.softRemove.mockResolvedValue(cliente);

      const resultado = await service.remove(1);

      expect(resultado).toEqual(cliente);
      expect(repositoryMock.softRemove).toHaveBeenCalledWith(cliente);
    });

    it('debe lanzar NotFoundException si no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
    });
  });
});
