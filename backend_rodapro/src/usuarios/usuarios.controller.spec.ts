import { Test, TestingModule } from '@nestjs/testing';
import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from './usuarios.service';
import { Usuario } from './entities/usuario.entity';
import { Rol } from '../common/enums';
import { createServiceMock } from '../common/testing/mocks';

describe('UsuariosController', () => {
  let controller: UsuariosController;

  const usuario = {
    id: 1,
    nombreCompleto: 'Marcelo Quispe',
    usuario: 'mquispe',
    rol: Rol.VENDEDOR,
    estado: true,
  };
  const actual = { id: 5, usuario: 'admin', rol: Rol.ADMINISTRADOR } as Usuario;

  const serviceMock = { ...createServiceMock(), restablecerClave: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsuariosController],
      providers: [{ provide: UsuariosService, useValue: serviceMock }],
    }).compile();

    controller = module.get<UsuariosController>(UsuariosController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe crear un usuario', async () => {
    const dto = { nombreCompleto: 'Marcelo Quispe', usuario: 'mquispe', rol: Rol.VENDEDOR };
    serviceMock.create.mockResolvedValue(usuario);

    const resultado = await controller.create(dto);

    expect(resultado).toEqual(usuario);
    expect(serviceMock.create).toHaveBeenCalledWith(dto);
  });

  it('debe listar los usuarios con paginación y filtros', async () => {
    const respuesta = { data: [usuario], total: 1, page: 1, limit: 10, totalPages: 1 };
    const query = { page: 1, limit: 10, search: 'marcelo', estado: true };
    serviceMock.findAll.mockResolvedValue(respuesta);

    const resultado = await controller.findAll(query);

    expect(resultado).toEqual(respuesta);
    expect(serviceMock.findAll).toHaveBeenCalledWith(query);
  });

  it('debe obtener un usuario convirtiendo el id a número', async () => {
    serviceMock.findOne.mockResolvedValue(usuario);

    const resultado = await controller.findOne('1');

    expect(resultado).toEqual(usuario);
    expect(serviceMock.findOne).toHaveBeenCalledWith(1);
  });

  it('debe actualizar un usuario enviando el id del usuario actual', async () => {
    const dto = { rol: Rol.ALMACENERO };
    serviceMock.update.mockResolvedValue({ ...usuario, ...dto });

    const resultado = await controller.update('1', dto, actual);

    expect(resultado.rol).toBe(Rol.ALMACENERO);
    expect(serviceMock.update).toHaveBeenCalledWith(1, dto, 5);
  });

  it('debe restablecer la clave de un usuario', async () => {
    serviceMock.restablecerClave.mockResolvedValue({ mensaje: 'ok' });

    const resultado = await controller.restablecerClave('1');

    expect(resultado).toEqual({ mensaje: 'ok' });
    expect(serviceMock.restablecerClave).toHaveBeenCalledWith(1);
  });

  it('debe eliminar un usuario enviando el id del usuario actual', async () => {
    serviceMock.remove.mockResolvedValue(usuario);

    const resultado = await controller.remove('1', actual);

    expect(resultado).toEqual(usuario);
    expect(serviceMock.remove).toHaveBeenCalledWith(1, 5);
  });
});
