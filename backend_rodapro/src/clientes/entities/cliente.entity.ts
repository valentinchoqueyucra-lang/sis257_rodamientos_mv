import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TipoDocumento } from '../../common/enums';

@Entity('clientes')
export class Cliente {
  @PrimaryGeneratedColumn('identity')
  id: number;

  @Column('varchar', { length: 100 })
  nombre: string;

  @Column('varchar', { length: 100, nullable: true })
  apellido: string | null;

  /** Tipo del documento guardado en ciNit (CI, NIT, carnet de extranjero o pasaporte). */
  @Column('varchar', { length: 20, name: 'tipo_documento', default: TipoDocumento.CI })
  tipoDocumento: string;

  /** Número del documento (único para todos los tipos). */
  @Column('varchar', { length: 30, name: 'ci_nit', unique: true })
  ciNit: string;

  @Column('varchar', { length: 30, nullable: true })
  telefono: string | null;

  @Column('varchar', { length: 255, nullable: true })
  direccion: string | null;

  @Column('boolean', { default: true })
  estado: boolean;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @UpdateDateColumn({ name: 'fecha_modificacion' })
  fechaModificacion: Date;

  @DeleteDateColumn({ name: 'fecha_eliminacion' })
  fechaEliminacion: Date;
}
