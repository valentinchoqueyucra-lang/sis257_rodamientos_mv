import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { Usuario } from './entities/usuario.entity';
import { Rol } from '../common/enums';
import { createQueryBuilderMock, createRepositoryMock } from '../common/testing/mocks';

describe('UsuariosService', () => {
  let service: UsuariosService;

  const usuario = {
    id: 1,
    nombreCompleto: 'Marcelo Quispe',
    usuario: 'mquispe',
    rol: Rol.VENDEDOR,
    estado: true,
  };

  const repositoryMock = createRepositoryMock();
  const queryBuilderMock = createQueryBuilderMock();
  const entorno = { ...process.env };

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.DEFAULT_PASSWORD = 'hola123';
    repositoryMock.createQueryBuilder.mockReturnValue(queryBuilderMock);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuariosService,
        { provide: getRepositoryToken(Usuario), useValue: repositoryMock },
      ],
    }).compile();

    service = module.get<UsuariosService>(UsuariosService);
  });

  afterAll(() => {
    process.env = entorno;
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('onApplicationBootstrap', () => {
    it('debe crear el administrador inicial si no hay usuarios', async () => {
      repositoryMock.count.mockResolvedValue(0);
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      await service.onApplicationBootstrap();

      expect(repositoryMock.save).toHaveBeenCalledTimes(1);
      const guardado = repositoryMock.save.mock.calls[0][0] as Usuario;
      expect(guardado.rol).toBe(Rol.ADMINISTRADOR);
      expect(guardado.clave).toBe('hola123');
    });

    it('no debe crear nada si ya existen usuarios', async () => {
      repositoryMock.count.mockResolvedValue(3);

      await service.onApplicationBootstrap();

      expect(repositoryMock.save).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('debe crear un usuario con la clave por defecto', async () => {
      repositoryMock.findOne.mockResolvedValue(null);
      repositoryMock.save.mockResolvedValue({ id: 1 });
      repositoryMock.findOneBy.mockResolvedValue(usuario);

      const resultado = await service.create({
        nombreCompleto: 'Marcelo Quispe',
        usuario: 'mquispe',
        rol: Rol.VENDEDOR,
      });

      expect(resultado).toEqual(usuario);
      const guardado = repositoryMock.save.mock.calls[0][0] as Usuario;
      expect(guardado.clave).toBe('hola123');
    });

    it('debe lanzar ConflictException si el usuario ya existe', async () => {
      repositoryMock.findOne.mockResolvedValue(usuario);

      await expect(
        service.create({ nombreCompleto: 'Otro', usuario: 'mquispe', rol: Rol.VENDEDOR }),
      ).rejects.toThrow(ConflictException);
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('debe retornar la lista paginada de usuarios', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[usuario], 1]);

      const resultado = await service.findAll({ page: 1, limit: 10 });

      expect(resultado).toEqual({ data: [usuario], total: 1, page: 1, limit: 10, totalPages: 1 });
      expect(queryBuilderMock.orderBy).toHaveBeenCalledWith('usuarios.nombreCompleto', 'ASC');
    });

    it('debe aplicar la búsqueda y el filtro de estado', async () => {
      queryBuilderMock.getManyAndCount.mockResolvedValue([[usuario], 1]);

      await service.findAll({ page: 2, limit: 5, search: 'quispe', estado: true });

      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith('usuarios.estado = :estado', {
        estado: true,
      });
      expect(queryBuilderMock.andWhere).toHaveBeenCalledTimes(2);
      expect(queryBuilderMock.skip).toHaveBeenCalledWith(5);
    });
  });

  describe('findOne', () => {
    it('debe retornar un usuario por su id', async () => {
      repositoryMock.findOneBy.mockResolvedValue(usuario);

      const resultado = await service.findOne(1);

      expect(resultado).toEqual(usuario);
      expect(repositoryMock.findOneBy).toHaveBeenCalledWith({ id: 1 });
    });

    it('debe lanzar NotFoundException si el usuario no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('debe actualizar un usuario', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...usuario });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      const resultado = await service.update(1, { nombreCompleto: 'Marcelo Quispe Rojas' }, 5);

      expect(resultado.nombreCompleto).toBe('Marcelo Quispe Rojas');
    });

    it('debe permitir desactivar a otro usuario', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...usuario });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      const resultado = await service.update(1, { estado: false }, 5);

      expect(resultado.estado).toBe(false);
    });

    it('no debe permitir que un usuario se desactive a sí mismo', async () => {
      await expect(service.update(1, { estado: false }, 1)).rejects.toThrow(BadRequestException);
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });

    it('debe lanzar ConflictException si el nuevo nombre de usuario ya existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...usuario });
      repositoryMock.findOne.mockResolvedValue({ id: 2, usuario: 'lflores' });

      await expect(service.update(1, { usuario: 'lflores' }, 5)).rejects.toThrow(ConflictException);
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si el usuario a actualizar no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.update(99, { nombreCompleto: 'X' }, 5)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('restablecerClave', () => {
    it('debe restablecer la clave a la clave por defecto', async () => {
      repositoryMock.findOneBy.mockResolvedValue({ ...usuario });
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      const resultado = await service.restablecerClave(1);

      expect(resultado.mensaje).toContain('restablecida');
      const guardado = repositoryMock.save.mock.calls[0][0] as Usuario;
      expect(guardado.clave).toBe('hola123');
    });

    it('debe lanzar NotFoundException si el usuario no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.restablecerClave(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('cambiarClave', () => {
    it('debe cambiar la clave cuando la actual es correcta', async () => {
      const conClave = {
        id: 1,
        clave: 'hash',
        validatePassword: jest.fn().mockResolvedValue(true),
      };
      repositoryMock.findOne.mockResolvedValue(conClave);
      repositoryMock.save.mockImplementation(datos => Promise.resolve(datos));

      await service.cambiarClave(1, 'hola123', 'nueva456');

      expect(conClave.validatePassword).toHaveBeenCalledWith('hola123');
      expect(repositoryMock.save).toHaveBeenCalledWith(
        expect.objectContaining({ clave: 'nueva456' }),
      );
    });

    it('debe lanzar BadRequestException si la clave actual es incorrecta', async () => {
      const conClave = {
        id: 1,
        clave: 'hash',
        validatePassword: jest.fn().mockResolvedValue(false),
      };
      repositoryMock.findOne.mockResolvedValue(conClave);

      await expect(service.cambiarClave(1, 'mala', 'nueva456')).rejects.toThrow(
        BadRequestException,
      );
      expect(repositoryMock.save).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si el usuario no existe', async () => {
      repositoryMock.findOne.mockResolvedValue(null);

      await expect(service.cambiarClave(99, 'a', 'b')).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('debe eliminar un usuario (borrado lógico)', async () => {
      repositoryMock.findOneBy.mockResolvedValue(usuario);
      repositoryMock.softRemove.mockResolvedValue(usuario);

      const resultado = await service.remove(1, 5);

      expect(resultado).toEqual(usuario);
      expect(repositoryMock.softRemove).toHaveBeenCalledWith(usuario);
    });

    it('no debe permitir que un usuario se elimine a sí mismo', async () => {
      await expect(service.remove(1, 1)).rejects.toThrow(BadRequestException);
      expect(repositoryMock.softRemove).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si el usuario a eliminar no existe', async () => {
      repositoryMock.findOneBy.mockResolvedValue(null);

      await expect(service.remove(99, 5)).rejects.toThrow(NotFoundException);
    });
  });

  describe('validate', () => {
    const conClave = (valida: boolean, estado = true) => ({
      ...usuario,
      estado,
      clave: 'hash',
      validatePassword: jest.fn().mockResolvedValue(valida),
    });

    it('debe retornar el usuario sin la clave si las credenciales son correctas', async () => {
      repositoryMock.findOne.mockResolvedValue(conClave(true));

      const resultado = await service.validate('mquispe', 'hola123');

      expect(resultado.usuario).toBe('mquispe');
      expect(resultado.clave).toBe('');
    });

    it('debe lanzar NotFoundException si el usuario no existe', async () => {
      repositoryMock.findOne.mockResolvedValue(null);

      await expect(service.validate('nadie', 'x')).rejects.toThrow(NotFoundException);
    });

    it('debe lanzar UnauthorizedException si la clave es incorrecta', async () => {
      repositoryMock.findOne.mockResolvedValue(conClave(false));

      await expect(service.validate('mquispe', 'mala')).rejects.toThrow(UnauthorizedException);
    });

    it('debe lanzar UnauthorizedException si el usuario está inactivo', async () => {
      repositoryMock.findOne.mockResolvedValue(conClave(true, false));

      await expect(service.validate('mquispe', 'hola123')).rejects.toThrow(UnauthorizedException);
    });
  });
});
