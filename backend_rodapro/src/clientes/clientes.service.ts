import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Cliente } from './entities/cliente.entity';
import { Brackets, Repository } from 'typeorm';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class ClientesService {
  constructor(@InjectRepository(Cliente) private readonly clienteRepository: Repository<Cliente>) {}

  async create(createClienteDto: CreateClienteDto): Promise<Cliente> {
    let cliente = await this.clienteRepository.findOne({
      where: { ciNit: createClienteDto.ciNit },
      withDeleted: true,
    });
    if (cliente) throw new ConflictException('Ya existe un cliente con ese documento');

    cliente = new Cliente();
    Object.assign(cliente, createClienteDto);
    return this.clienteRepository.save(cliente);
  }

  async findAll(query: PaginationQueryDto) {
    const { page = 1, limit = 10, search, estado } = query;
    const skip = (page - 1) * limit;

    const qb = this.clienteRepository.createQueryBuilder('clientes');

    if (estado !== undefined) qb.andWhere('clientes.estado = :estado', { estado });

    if (search && search.trim() !== '') {
      qb.andWhere(
        new Brackets(subQb => {
          subQb
            .where('clientes.nombre ILIKE :search', { search: `%${search}%` })
            .orWhere('clientes.apellido ILIKE :search', { search: `%${search}%` })
            .orWhere('clientes.ciNit ILIKE :search', { search: `%${search}%` })
            .orWhere('clientes.telefono ILIKE :search', { search: `%${search}%` });
        }),
      );
    }

    const [data, total] = await qb
      .orderBy('clientes.nombre', 'ASC')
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

  async findOne(id: number): Promise<Cliente> {
    const cliente = await this.clienteRepository.findOneBy({ id });
    if (!cliente) throw new NotFoundException('El cliente no existe');
    return cliente;
  }

  async update(id: number, updateClienteDto: UpdateClienteDto): Promise<Cliente> {
    const cliente = await this.findOne(id);
    if (updateClienteDto.ciNit && updateClienteDto.ciNit !== cliente.ciNit) {
      const existe = await this.clienteRepository.findOne({
        where: { ciNit: updateClienteDto.ciNit },
        withDeleted: true,
      });
      if (existe) throw new ConflictException('Ya existe un cliente con ese documento');
    }
    Object.assign(cliente, updateClienteDto);
    return this.clienteRepository.save(cliente);
  }

  async remove(id: number): Promise<Cliente> {
    const cliente = await this.findOne(id);
    return this.clienteRepository.softRemove(cliente);
  }
}
