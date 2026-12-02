import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { Rol } from '../../common/enums';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  const reflectorMock = { getAllAndOverride: jest.fn() };

  const crearContexto = (user?: { rol: string }) =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new RolesGuard(reflectorMock as unknown as Reflector);
  });

  it('debe permitir el acceso si la ruta no exige roles', () => {
    reflectorMock.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(crearContexto())).toBe(true);
  });

  it('debe permitir el acceso si la lista de roles está vacía', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([]);

    expect(guard.canActivate(crearContexto({ rol: Rol.VENDEDOR }))).toBe(true);
  });

  it('debe permitir el acceso si el usuario tiene un rol autorizado', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([Rol.ADMINISTRADOR, Rol.VENDEDOR]);

    expect(guard.canActivate(crearContexto({ rol: Rol.VENDEDOR }))).toBe(true);
  });

  it('debe lanzar ForbiddenException si el rol no está autorizado', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([Rol.ADMINISTRADOR]);

    expect(() => guard.canActivate(crearContexto({ rol: Rol.ALMACENERO }))).toThrow(
      ForbiddenException,
    );
  });

  it('debe lanzar ForbiddenException si no hay usuario autenticado', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([Rol.ADMINISTRADOR]);

    expect(() => guard.canActivate(crearContexto())).toThrow(ForbiddenException);
  });
});
