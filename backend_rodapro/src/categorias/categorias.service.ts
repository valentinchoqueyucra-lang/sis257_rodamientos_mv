import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Categoria } from './entities/categoria.entity';
import { Repository } from 'typeorm';

@Injectable()
export class CategoriasService {
  constructor(
    @InjectRepository(Categoria) private readonly categoriaRepository: Repository<Categoria>,
  ) {}

  async create(createCategoriaDto: CreateCategoriaDto): Promise<Categoria> {
    let categoria = await this.categoriaRepository.findOne({
      where: { nombre: createCategoriaDto.nombre },
      withDeleted: true,
    });
    if (categoria) throw new ConflictException('La categoría ${categoria.id} ya existe');

    categoria = new Categoria();
    Object.assign(categoria, createCategoriaDto);
    return this.categoriaRepository.save(categoria);
  }

  async findAll(estado?: boolean): Promise<Categoria[]> {
    return this.categoriaRepository.find({
      where: estado === undefined ? {} : { estado },
      order: { nombre: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Categoria> {
    const categoria = await this.categoriaRepository.findOneBy({ id });
    if (!categoria) throw new NotFoundException('La categoría no existe');
    return categoria;
  }

  async update(id: number, updateCategoriaDto: UpdateCategoriaDto): Promise<Categoria> {
    const categoria = await this.findOne(id);
    if (updateCategoriaDto.nombre && updateCategoriaDto.nombre !== categoria.nombre) {
      const existe = await this.categoriaRepository.findOne({
        where: { nombre: updateCategoriaDto.nombre },
        withDeleted: true,
      });
      if (existe) throw new ConflictException('La categoría ya existe');
    }
    Object.assign(categoria, updateCategoriaDto);
    return this.categoriaRepository.save(categoria);
  }

  async remove(id: number): Promise<Categoria> {
    const categoria = await this.findOne(id);
    return this.categoriaRepository.softRemove(categoria);
  }
}
