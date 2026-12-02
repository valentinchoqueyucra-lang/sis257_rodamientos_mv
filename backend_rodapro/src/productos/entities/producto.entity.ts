import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Categoria } from '../../categorias/entities/categoria.entity';
import { decimalTransformer } from '../../common/transformers';

@Entity('productos')
export class Producto {
  @PrimaryGeneratedColumn('identity')
  id: number;

  @Column('integer', { name: 'id_categoria' })
  idCategoria: number;

  @Column('varchar', { length: 50, unique: true })
  codigo: string;

  @Column('varchar', { length: 150 })
  nombre: string;

  @Column('varchar', { length: 255, nullable: true })
  descripcion: string | null;

  @Column('varchar', { length: 80, nullable: true })
  marca: string | null;

  @Column('varchar', { length: 500, name: 'url_imagen', nullable: true })
  urlImagen: string | null;

  @Column('varchar', { length: 30, name: 'unidad_medida', default: 'UNIDAD' })
  unidadMedida: string;

  @Column('numeric', {
    precision: 12,
    scale: 2,
    name: 'precio_compra',
    default: 0,
    transformer: decimalTransformer,
  })
  precioCompra: number;

  @Column('numeric', {
    precision: 12,
    scale: 2,
    name: 'precio_venta',
    default: 0,
    transformer: decimalTransformer,
  })
  precioVenta: number;

  @Column('integer', { default: 0 })
  stock: number;

  @Column('integer', { name: 'stock_minimo', default: 0 })
  stockMinimo: number;

  @Column('boolean', { default: true })
  estado: boolean;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @UpdateDateColumn({ name: 'fecha_modificacion' })
  fechaModificacion: Date;

  @DeleteDateColumn({ name: 'fecha_eliminacion' })
  fechaEliminacion: Date;

  @ManyToOne(() => Categoria, categoria => categoria.productos)
  @JoinColumn({ name: 'id_categoria', referencedColumnName: 'id' })
  categoria: Categoria;
}
