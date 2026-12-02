import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateProveedorDto } from './dto/create-proveedor.dto';
import { UpdateProveedorDto } from './dto/update-proveedor.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Proveedor } from './entities/proveedor.entity';
import { Brackets, Repository } from 'typeorm';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class ProveedoresService {
  constructor(
    @InjectRepository(Proveedor) private readonly proveedorRepository: Repository<Proveedor>,
  ) {}

  async create(createProveedorDto: CreateProveedorDto): Promise<Proveedor> {
    let proveedor = await this.proveedorRepository.findOne({
      where: { nit: createProveedorDto.nit },
      withDeleted: true,
    });
    if (proveedor) throw new ConflictException('Ya existe un proveedor con ese NIT');

    proveedor = new Proveedor();
    Object.assign(proveedor, createProveedorDto);
    return this.proveedorRepository.save(proveedor);
  }

  async findAll(query: PaginationQueryDto) {
    const { page = 1, limit = 10, search, estado } = query;
    const skip = (page - 1) * limit;

    const qb = this.proveedorRepository.createQueryBuilder('proveedores');

    if (estado !== undefined) qb.andWhere('proveedores.estado = :estado', { estado });

    if (search && search.trim() !== '') {
      qb.andWhere(
        new Brackets(subQb => {
          subQb
            .where('proveedores.nombreEmpresa ILIKE :search', { search: `%${search}%` })
            .orWhere('proveedores.nit ILIKE :search', { search: `%${search}%` })
            .orWhere('proveedores.telefono ILIKE :search', { search: `%${search}%` });
        }),
      );
    }

    const [data, total] = await qb
      .orderBy('proveedores.nombreEmpresa', 'ASC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number): Promise<Proveedor> {
    const proveedor = await this.proveedorRepository.findOneBy({ id });
    if (!proveedor) throw new NotFoundException('El proveedor no existe');
    return proveedor;
  }

  async update(id: number, updateProveedorDto: UpdateProveedorDto): Promise<Proveedor> {
    const proveedor = await this.findOne(id);
    if (updateProveedorDto.nit && updateProveedorDto.nit !== proveedor.nit) {
      const existe = await this.proveedorRepository.findOne({
        where: { nit: updateProveedorDto.nit },
        withDeleted: true,
      });
      if (existe) throw new ConflictException('Ya existe un proveedor con ese NIT');
    }
    Object.assign(proveedor, updateProveedorDto);
    return this.proveedorRepository.save(proveedor);
  }

  async remove(id: number): Promise<Proveedor> {
    const proveedor = await this.findOne(id);
    return this.proveedorRepository.softRemove(proveedor);
  }
}
