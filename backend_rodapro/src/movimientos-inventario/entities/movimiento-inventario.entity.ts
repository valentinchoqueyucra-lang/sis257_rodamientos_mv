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
import { Producto } from '../../productos/entities/producto.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';

/** Kardex: cada cambio de stock deja una fila aquí. */
@Entity('movimientos_inventario')
export class MovimientoInventario {
  @PrimaryGeneratedColumn('identity')
  id: number;

  @Column('integer', { name: 'id_producto' })
  idProducto: number;

  @Column('integer', { name: 'id_usuario' })
  idUsuario: number;

  @Column('timestamptz', { default: () => 'now()' })
  fecha: Date;

  @Column('varchar', { length: 10, name: 'tipo_movimiento' })
  tipoMovimiento: string;

  /** Siempre positiva; el sentido lo da tipoMovimiento. */
  @Column('integer')
  cantidad: number;

  @Column('varchar', { length: 20, name: 'referencia_tipo' })
  referenciaTipo: string;

  /** Id de la venta / compra / producto que originó el movimiento. */
  @Column('integer', { name: 'referencia_id', nullable: true })
  referenciaId: number | null;

  @Column('integer', { name: 'stock_anterior' })
  stockAnterior: number;

  @Column('integer', { name: 'stock_resultante' })
  stockResultante: number;

  @Column('varchar', { length: 255, nullable: true })
  observacion: string | null;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @UpdateDateColumn({ name: 'fecha_modificacion' })
  fechaModificacion: Date;

  @DeleteDateColumn({ name: 'fecha_eliminacion' })
  fechaEliminacion: Date;

  @ManyToOne(() => Producto)
  @JoinColumn({ name: 'id_producto', referencedColumnName: 'id' })
  producto: Producto;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario;
}
