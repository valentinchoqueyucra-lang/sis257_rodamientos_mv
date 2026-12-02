import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDefined,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { MetodoPago } from '../../common/enums';

export class DetalleVentaDto {
  @ApiProperty()
  @IsDefined({ message: 'El id del producto es obligatorio' })
  @IsInt({ message: 'El id del producto debe ser tipo numérico' })
  readonly idProducto: number;

  @ApiProperty()
  @IsDefined({ message: 'La cantidad es obligatoria' })
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad debe ser mayor a 0' })
  readonly cantidad: number;

  /** Descuento en Bs. sobre toda la línea (no por unidad). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El descuento debe ser numérico con máximo 2 decimales' },
  )
  @Min(0, { message: 'El descuento no puede ser negativo' })
  readonly descuento?: number;
}

export class CreateVentaDto {
  /** Opcional: venta al paso, sin cliente registrado. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'El id del cliente debe ser tipo numérico' })
  readonly idCliente?: number | null;

  /** Descuento global en Bs. sobre el subtotal. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El descuento debe ser numérico con máximo 2 decimales' },
  )
  @Min(0, { message: 'El descuento no puede ser negativo' })
  readonly descuento?: number;

  @ApiProperty({ enum: MetodoPago })
  @IsEnum(MetodoPago, { message: 'El método de pago debe ser EFECTIVO o QR' })
  readonly metodoPago: MetodoPago;

  /** Nº de transacción / comprobante QR. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'La referencia debe ser de tipo cadena' })
  @MaxLength(100, { message: 'La referencia no puede tener más de 100 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly referencia?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'La observación debe ser de tipo cadena' })
  @MaxLength(255, { message: 'La observación no puede tener más de 255 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly observacion?: string;

  @ApiProperty({ type: () => [DetalleVentaDto] })
  @IsArray({ message: 'El detalle debe ser una lista' })
  @ArrayMinSize(1, { message: 'La venta debe tener al menos un producto' })
  @ValidateNested({ each: true })
  @Type(() => DetalleVentaDto)
  readonly detalles: DetalleVentaDto[];
}
