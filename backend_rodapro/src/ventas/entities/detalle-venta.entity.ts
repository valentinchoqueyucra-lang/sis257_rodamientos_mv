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
import { decimalTransformer } from '../../common/transformers';
import { Producto } from '../../productos/entities/producto.entity';
import { Venta } from './venta.entity';

@Entity('detalles_venta')
@Check('ck_detalles_venta_cantidad_positiva', '"cantidad" > 0')
export class DetalleVenta {
  @PrimaryGeneratedColumn('identity')
  id: number;

  @Column('integer', { name: 'id_venta' })
  idVenta: number;

  @Column('integer', { name: 'id_producto' })
  idProducto: number;

  @Column('integer')
  cantidad: number;

  /** Precio de venta del producto al momento de la venta. */
  @Column('numeric', {
    precision: 12,
    scale: 2,
    name: 'precio_unitario',
    transformer: decimalTransformer,
  })
  precioUnitario: number;

  /** Descuento (Bs.) aplicado a la línea completa. */
  @Column('numeric', { precision: 12, scale: 2, default: 0, transformer: decimalTransformer })
  descuento: number;

  /** cantidad * precioUnitario - descuento. */
  @Column('numeric', { precision: 12, scale: 2, transformer: decimalTransformer })
  subtotal: number;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @UpdateDateColumn({ name: 'fecha_modificacion' })
  fechaModificacion: Date;

  @DeleteDateColumn({ name: 'fecha_eliminacion' })
  fechaEliminacion: Date;

  @ManyToOne(() => Venta, venta => venta.detalles)
  @JoinColumn({ name: 'id_venta', referencedColumnName: 'id' })
  venta: Venta;

  @ManyToOne(() => Producto)
  @JoinColumn({ name: 'id_producto', referencedColumnName: 'id' })
  producto: Producto;
}
