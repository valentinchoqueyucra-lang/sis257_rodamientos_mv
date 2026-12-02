import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CategoriasService } from './categorias.service';
import { Categoria } from './entities/categoria.entity';
import { createRepositoryMock } from '../common/testing/mocks';

describe('CategoriasService', () => {
  let service: CategoriasService;

  const categoria = { id: 1, nombre: 'Frenos', descripcion: 'Pastillas y discos', estado: true };

  const repositoryMock = createRepositoryMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriasService,
        { provide: getRepositoryToken(Categoria), useValue: repositoryMock },
      ],
    }).compile();

    service = module.get<CategoriasService>(CategoriasService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('debe crear una categoría nueva', async () => {
      repositoryMock.findOne.mockResolvedValue(null);
      repositoryMock.save.mockResolvedValue(categoria);

      const resultado = await service.create({
        nombre: 'Frenos',
        descripcion: 'Pastillas y discos',
      });

      expect(resultado).toEqual(categoria);
      expect(repositoryMock.save).toHaveBeenCalled();
    });

    it('debe buscar duplicados incluyendo las categorías eliminadas', async () => {
      repositoryMock.findOne.mockResolvedValue(null);
      repositoryMock.save.mockResolvedValue(categoria);

      await service.create({ nombre: 'Frenos' });

      expect(repositoryMock.findOne).toHaveBeenCalledWith({
        where: { nombre: 'Frenos' },
        withDeleted: true,
      });
    });

    it('debe lanzar ConflictException si la categoría ya existe', async () => {
      repositoryMock.findOne.mockResolvedValue(categoria);

      await expect(service.create({ nombre: 'Frenos' })).rejects.toThrow(ConflictException);
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('debe retornar todas las categorías ordenadas por nombre', async () => {
      repositoryMock.find.mockResolvedValue([categoria]);

      const resultado = await service.findAll();

      expect(resultado).toEqual([categoria]);
      expect(repositoryMock.find).toHaveBeenCalledWith({ where: {}, order: { nombre: 'ASC' } });
    });

    it('debe filtrar por estado cuando se indica', async () => {
      repositoryMock.find.mockResolvedValue([categoria]);

      await service.findAll(true);

      expect(repositoryMock.find).toHaveBeenCalledWith({
        where: { estado: true },
        order: { nombre: 'ASC' },
      });
    });

    it('debe permitir filtrar solo las inactivas', async () => {
      repositoryMock.find.mockResolvedValue([]);

      await service.findAll(false);

      expect(repositoryMock.find).toHaveBeenCalledWith({
        where: { estado: false },
        order: { nombre: 'ASC' },
      });
    });
  });

  describe('findOne', () => {
    it('debe retornar una categoría por su id', async () => {
      repositoryMock.findOneBy.mockResolvedValue(categoria);

      const resultado = await service.findOne(1);

      expect(resultado).toEqual(categoria);
      expect(repositoryMock.findOneBy).toHaveBeenCalledWith({ id: 1 });
    });

    it('debe lanzar NotFoundException si la categoría no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('debe actualizar una categoría', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...categoria });
      repositoryMock.findOne.mockResolvedValue(null);
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      const resultado = await service.update(1, { nombre: 'Frenos y discos' });

      expect(resultado.nombre).toBe('Frenos y discos');
    });

    it('no debe validar duplicados si el nombre no cambia', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...categoria });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      await service.update(1, { nombre: 'Frenos', descripcion: 'Otra descripción' });

      expect(repositoryMock.findOne).not.toHaveBeenCalled();
    });

    it('debe permitir desactivar una categoría', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...categoria });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      const resultado = await service.update(1, { estado: false });

      expect(resultado.estado).toBe(false);
    });

    it('debe lanzar ConflictException si el nuevo nombre ya existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...categoria });
      repositoryMock.findOne.mockResolvedValue({ id: 2, nombre: 'Filtros' });

      await expect(service.update(1, { nombre: 'Filtros' })).rejects.toThrow(ConflictException);
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si la categoría a actualizar no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.update(99, { nombre: 'X' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('debe eliminar una categoría (borrado lógico)', async () => {
      repositoryMock.findOneBy.mockResolvedValue(categoria);
      repositoryMock.softRemove.mockResolvedValue(categoria);

      const resultado = await service.remove(1);

      expect(resultado).toEqual(categoria);
      expect(repositoryMock.softRemove).toHaveBeenCalledWith(categoria);
    });

    it('debe lanzar NotFoundException si la categoría a eliminar no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
    });
  });
});
