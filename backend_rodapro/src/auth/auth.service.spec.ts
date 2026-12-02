import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UsuariosService } from '../usuarios/usuarios.service';

describe('AuthService', () => {
  let service: AuthService;

  const usuario = {
    id: 1,
    nombreCompleto: 'Administrador',
    usuario: 'admin',
    rol: 'ADMINISTRADOR',
    estado: true,
  };

  const usuariosServiceMock = { validate: jest.fn(), cambiarClave: jest.fn(), findOne: jest.fn() };
  const jwtServiceMock = { signAsync: jest.fn() };
  const entorno = { ...process.env };

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.JWT_TOKEN = 'secreto';
    process.env.JWT_TOKEN_EXPIRATION = '3600s';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsuariosService, useValue: usuariosServiceMock },
        { provide: JwtService, useValue: jwtServiceMock },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterAll(() => {
    process.env = entorno;
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('debe retornar los datos del usuario con el token de acceso', async () => {
      usuariosServiceMock.validate.mockResolvedValue(usuario);
      jwtServiceMock.signAsync.mockResolvedValue('token.jwt');

      const resultado = await service.login({ usuario: 'admin', clave: 'hola123' });

      expect(resultado).toEqual({ ...usuario, access_token: 'token.jwt' });
      expect(usuariosServiceMock.validate).toHaveBeenCalledWith('admin', 'hola123');
      expect(jwtServiceMock.signAsync).toHaveBeenCalledWith(
        { sub: 1 },
        { secret: 'secreto', expiresIn: '3600s' },
      );
    });

    it('debe propagar el error si las credenciales no son válidas', async () => {
      usuariosServiceMock.validate.mockRejectedValue(new UnauthorizedException('Clave incorrecta'));

      await expect(service.login({ usuario: 'admin', clave: 'mala' })).rejects.toThrow(
        UnauthorizedException,
      );
      expect(jwtServiceMock.signAsync).not.toHaveBeenCalled();
    });
  });

  describe('cambiarClave', () => {
    it('debe delegar el cambio de clave y confirmar', async () => {
      usuariosServiceMock.cambiarClave.mockResolvedValue(undefined);

      const resultado = await service.cambiarClave(1, {
        claveActual: 'hola123',
        claveNueva: 'nueva456',
      });

      expect(resultado).toEqual({ mensaje: 'Clave actualizada correctamente' });
      expect(usuariosServiceMock.cambiarClave).toHaveBeenCalledWith(1, 'hola123', 'nueva456');
    });
  });

  describe('verifyPayload', () => {
    it('debe retornar el usuario del token', async () => {
      usuariosServiceMock.findOne.mockResolvedValue(usuario);

      const resultado = await service.verifyPayload({ sub: 1 });

      expect(resultado).toEqual(usuario);
    });

    it('debe lanzar UnauthorizedException si el usuario ya no existe', async () => {
      usuariosServiceMock.findOne.mockRejectedValue(new NotFoundException());

      await expect(service.verifyPayload({ sub: 99 })).rejects.toThrow(UnauthorizedException);
    });

    it('debe lanzar UnauthorizedException si el usuario está inactivo', async () => {
      usuariosServiceMock.findOne.mockResolvedValue({ ...usuario, estado: false });

      await expect(service.verifyPayload({ sub: 1 })).rejects.toThrow(UnauthorizedException);
    });
  });
});
