import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Cliente } from '../../clientes/entities/cliente.entity';
import { EstadoDocumento } from '../../common/enums';
import { decimalTransformer } from '../../common/transformers';
import { Pago } from '../../pagos/entities/pago.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { DetalleVenta } from './detalle-venta.entity';

@Entity('ventas')
@Check('ck_ventas_montos_no_negativos', '"total" >= 0 AND "descuento" >= 0')
export class Venta {
  @PrimaryGeneratedColumn('identity')
  id: number;

  @Column('integer', { name: 'id_cliente', nullable: true })
  idCliente: number | null;

  @Column('integer', { name: 'id_usuario' })
  idUsuario: number;

  @Column('timestamptz', { default: () => 'now()' })
  fecha: Date;

  /** Suma de los subtotales de línea (ya con descuento por línea). */
  @Column('numeric', { precision: 12, scale: 2, default: 0, transformer: decimalTransformer })
  subtotal: number;

  /** Descuento global (Bs.) sobre el subtotal. */
  @Column('numeric', { precision: 12, scale: 2, default: 0, transformer: decimalTransformer })
  descuento: number;

  @Column('numeric', { precision: 12, scale: 2, default: 0, transformer: decimalTransformer })
  total: number;

  @Column('varchar', { length: 255, nullable: true })
  observacion: string | null;

  @Column('varchar', { length: 15, default: EstadoDocumento.COMPLETADA })
  estado: string;

  @Column('varchar', { length: 200, name: 'motivo_anulacion', nullable: true })
  motivoAnulacion: string | null;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @UpdateDateColumn({ name: 'fecha_modificacion' })
  fechaModificacion: Date;

  @DeleteDateColumn({ name: 'fecha_eliminacion' })
  fechaEliminacion: Date;

  @ManyToOne(() => Cliente, { nullable: true })
  @JoinColumn({ name: 'id_cliente', referencedColumnName: 'id' })
  cliente: Cliente | null;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario;

  @OneToMany(() => DetalleVenta, detalle => detalle.venta)
  detalles: DetalleVenta[];

  @OneToMany(() => Pago, pago => pago.venta)
  pagos: Pago[];
}
