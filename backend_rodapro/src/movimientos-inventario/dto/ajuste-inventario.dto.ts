import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDefined,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { TipoMovimiento } from '../../common/enums';

export class AjusteInventarioDto {
  @ApiProperty()
  @IsDefined({ message: 'El id del producto es obligatorio' })
  @IsInt({ message: 'El id del producto debe ser tipo numérico' })
  readonly idProducto: number;

  /** ENTRADA suma stock, SALIDA lo descuenta (mermas, daños, correcciones). */
  @ApiProperty({ enum: TipoMovimiento })
  @IsNotEmpty({ message: 'El tipo de movimiento es obligatorio' })
  @IsEnum(TipoMovimiento, { message: 'El tipo de movimiento debe ser ENTRADA o SALIDA' })
  readonly tipoMovimiento: TipoMovimiento;

  @ApiProperty()
  @IsDefined({ message: 'La cantidad es obligatoria' })
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad debe ser mayor a 0' })
  readonly cantidad: number;

  /** Motivo del ajuste (obligatorio para dejar trazabilidad). */
  @ApiProperty()
  @IsNotEmpty({ message: 'La observación es obligatoria' })
  @IsString({ message: 'La observación debe ser de tipo cadena' })
  @MinLength(3, { message: 'La observación debe tener al menos 3 caracteres' })
  @MaxLength(255, { message: 'La observación no puede tener más de 255 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly observacion: string;
}
