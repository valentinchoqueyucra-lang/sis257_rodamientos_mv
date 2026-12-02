import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Usuario } from '../usuarios/entities/usuario.entity';

describe('AuthController', () => {
  let controller: AuthController;

  const serviceMock = { login: jest.fn(), cambiarClave: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: serviceMock }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('debe iniciar sesión', async () => {
    const dto = { usuario: 'admin', clave: 'hola123' };
    const respuesta = { id: 1, usuario: 'admin', access_token: 'token.jwt' };
    serviceMock.login.mockResolvedValue(respuesta);

    const resultado = await controller.login(dto);

    expect(resultado).toEqual(respuesta);
    expect(serviceMock.login).toHaveBeenCalledWith(dto);
  });

  it('debe cambiar la clave del usuario autenticado', async () => {
    const dto = { claveActual: 'hola123', claveNueva: 'nueva456' };
    serviceMock.cambiarClave.mockResolvedValue({ mensaje: 'Clave actualizada correctamente' });

    const resultado = await controller.cambiarClave(dto, { id: 7 } as Usuario);

    expect(resultado).toEqual({ mensaje: 'Clave actualizada correctamente' });
    expect(serviceMock.cambiarClave).toHaveBeenCalledWith(7, dto);
  });
});
