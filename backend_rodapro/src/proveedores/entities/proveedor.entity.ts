import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('proveedores')
export class Proveedor {
  @PrimaryGeneratedColumn('identity')
  id: number;

  @Column('varchar', { length: 150, name: 'nombre_empresa' })
  nombreEmpresa: string;

  @Column('varchar', { length: 30, unique: true })
  nit: string;

  @Column('varchar', { length: 30, nullable: true })
  telefono: string | null;

  @Column('varchar', { length: 255, nullable: true })
  direccion: string | null;

  @Column('varchar', { length: 120, nullable: true })
  email: string | null;

  @Column('boolean', { default: true })
  estado: boolean;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @UpdateDateColumn({ name: 'fecha_modificacion' })
  fechaModificacion: Date;

  @DeleteDateColumn({ name: 'fecha_eliminacion' })
  fechaEliminacion: Date;
}
