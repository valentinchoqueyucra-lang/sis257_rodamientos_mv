import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Usuario } from './entities/usuario.entity';
import { Brackets, Repository } from 'typeorm';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { Rol } from '../common/enums';

@Injectable()
export class UsuariosService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsuariosService.name);

  constructor(@InjectRepository(Usuario) private usuariosRepository: Repository<Usuario>) {}

  /** Crea el administrador inicial (clave = DEFAULT_PASSWORD) si no hay usuarios. */
  async onApplicationBootstrap() {
    if ((await this.usuariosRepository.count({ withDeleted: true })) > 0) return;

    const admin = new Usuario();
    admin.nombreCompleto = process.env.ADMIN_NOMBRE ?? 'Administrador RODAPRO';
    admin.usuario = process.env.ADMIN_USUARIO ?? 'admin';
    admin.clave = process.env.DEFAULT_PASSWORD ?? 'hola123';
    admin.rol = Rol.ADMINISTRADOR;
    await this.usuariosRepository.save(admin);
    this.logger.warn(`Usuario administrador inicial creado: "${admin.usuario}". Cambie su clave.`);
  }

  async create(createUsuarioDto: CreateUsuarioDto): Promise<Usuario> {
    let usuario = await this.usuariosRepository.findOne({
      where: { usuario: createUsuarioDto.usuario },
      withDeleted: true,
    });
    if (usuario) throw new ConflictException('El Usuario ya existe');

    usuario = new Usuario();
    Object.assign(usuario, createUsuarioDto);
    usuario.clave = process.env.DEFAULT_PASSWORD ?? '';
    const guardado = await this.usuariosRepository.save(usuario);
    return this.findOne(guardado.id);
  }

  async findAll(query: PaginationQueryDto) {
    const { page = 1, limit = 10, search, estado } = query;
    const skip = (page - 1) * limit;

    const qb = this.usuariosRepository.createQueryBuilder('usuarios');

    if (estado !== undefined) qb.andWhere('usuarios.estado = :estado', { estado });

    if (search && search.trim() !== '') {
      qb.andWhere(
        new Brackets(subQb => {
          subQb
            .where('usuarios.nombreCompleto ILIKE :search', { search: `%${search.trim()}%` })
            .orWhere('usuarios.usuario ILIKE :search', { search: `%${search.trim()}%` })
            .orWhere('usuarios.rol ILIKE :search', { search: `%${search.trim()}%` });
        }),
      );
    }

    const [data, total] = await qb
      .orderBy('usuarios.nombreCompleto', 'ASC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number): Promise<Usuario> {
    const usuario = await this.usuariosRepository.findOneBy({ id });
    if (!usuario) throw new NotFoundException('El Usuario no existe');
    return usuario;
  }

  async update(
    id: number,
    updateUsuarioDto: UpdateUsuarioDto,
    idActual?: number,
  ): Promise<Usuario> {
    const usuario = await this.findOne(id);
    if (idActual === id && updateUsuarioDto.estado === false) {
      throw new BadRequestException('No puede desactivar su propio usuario');
    }
    if (updateUsuarioDto.usuario && updateUsuarioDto.usuario !== usuario.usuario) {
      const existe = await this.usuariosRepository.findOne({
        where: { usuario: updateUsuarioDto.usuario },
        withDeleted: true,
      });
      if (existe) throw new ConflictException('El Usuario ya existe');
    }
    Object.assign(usuario, updateUsuarioDto);
    return this.usuariosRepository.save(usuario);
  }

  async restablecerClave(id: number): Promise<{ mensaje: string }> {
    const usuario = await this.findOne(id);
    usuario.clave = process.env.DEFAULT_PASSWORD ?? '';
    await this.usuariosRepository.save(usuario);
    return { mensaje: 'La clave fue restablecida a la clave por defecto' };
  }

  async cambiarClave(id: number, claveActual: string, claveNueva: string): Promise<void> {
    const usuario = await this.usuariosRepository.findOne({
      where: { id },
      select: { id: true, clave: true },
    });
    if (!usuario) throw new NotFoundException('El Usuario no existe');
    if (!(await usuario.validatePassword(claveActual))) {
      throw new BadRequestException('La clave actual es incorrecta');
    }
    usuario.clave = claveNueva;
    await this.usuariosRepository.save(usuario);
  }

  async remove(id: number, idActual?: number): Promise<Usuario> {
    if (idActual === id) throw new BadRequestException('No puede eliminar su propio usuario');
    const usuario = await this.findOne(id);
    return this.usuariosRepository.softRemove(usuario);
  }

  async validate(usuario: string, clave: string): Promise<Usuario> {
    const usuarioOk = await this.usuariosRepository.findOne({
      where: { usuario },
      select: {
        id: true,
        nombreCompleto: true,
        usuario: true,
        clave: true,
        rol: true,
        estado: true,
      },
    });

    if (!usuarioOk) throw new NotFoundException('Usuario inexistente');

    if (!(await usuarioOk?.validatePassword(clave))) {
      throw new UnauthorizedException('Clave incorrecta');
    }

    if (!usuarioOk.estado) {
      throw new UnauthorizedException('El usuario está inactivo. Contacte al administrador');
    }

    usuarioOk.clave = '';
    return usuarioOk;
  }
}
