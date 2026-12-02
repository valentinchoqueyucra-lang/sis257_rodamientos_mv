import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Compra } from '../../compras/entities/compra.entity';
import { MetodoPago } from '../../common/enums';
import { decimalTransformer } from '../../common/transformers';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { Venta } from '../../ventas/entities/venta.entity';

/** Un pago pertenece a una venta (cobro) o a una compra (pago a proveedor), nunca a ambas. */
@Entity('pagos')
@Check(
  'ck_pagos_venta_o_compra',
  '("id_venta" IS NOT NULL AND "id_compra" IS NULL) OR ("id_venta" IS NULL AND "id_compra" IS NOT NULL)',
)
export class Pago {
  @PrimaryGeneratedColumn('identity')
  id: number;

  @Column('integer', { name: 'id_venta', nullable: true })
  idVenta: number | null;

  @Column('integer', { name: 'id_compra', nullable: true })
  idCompra: number | null;

  @Column('integer', { name: 'id_usuario' })
  idUsuario: number;

  @Column('timestamptz', { default: () => 'now()' })
  fecha: Date;

  @Column('numeric', { precision: 12, scale: 2, transformer: decimalTransformer })
  monto: number;

  @Column('varchar', { length: 10, name: 'metodo_pago', default: MetodoPago.EFECTIVO })
  metodoPago: string;

  @Column('varchar', { length: 100, nullable: true })
  referencia: string | null;

  /** true cuando la venta o compra asociada fue anulada. */
  @Column('boolean', { default: false })
  anulado: boolean;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @UpdateDateColumn({ name: 'fecha_modificacion' })
  fechaModificacion: Date;

  @DeleteDateColumn({ name: 'fecha_eliminacion' })
  fechaEliminacion: Date;

  @ManyToOne(() => Venta, venta => venta.pagos, { nullable: true })
  @JoinColumn({ name: 'id_venta', referencedColumnName: 'id' })
  venta: Venta | null;

  @ManyToOne(() => Compra, compra => compra.pagos, { nullable: true })
  @JoinColumn({ name: 'id_compra', referencedColumnName: 'id' })
  compra: Compra | null;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario;
}
