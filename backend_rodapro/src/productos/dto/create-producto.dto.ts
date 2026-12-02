import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsDefined,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateProductoDto {
  @ApiProperty()
  @IsDefined({ message: 'La categoría es obligatoria' })
  @IsInt({ message: 'La categoría debe ser tipo numérico entero' })
  readonly idCategoria: number;

  @ApiProperty()
  @IsNotEmpty({ message: 'El código es obligatorio' })
  @IsString({ message: 'El código debe ser de tipo cadena' })
  @MaxLength(50, { message: 'El código no puede tener más de 50 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly codigo: string;

  @ApiProperty()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString({ message: 'El nombre debe ser de tipo cadena' })
  @MaxLength(150, { message: 'El nombre no puede tener más de 150 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly nombre: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'La descripción debe ser de tipo cadena' })
  @MaxLength(255, { message: 'La descripción no puede tener más de 255 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly descripcion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'La marca debe ser de tipo cadena' })
  @MaxLength(80, { message: 'La marca no puede tener más de 80 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly marca?: string;

  @ApiPropertyOptional({ description: 'URL de la imagen del producto' })
  @IsOptional()
  @IsUrl(
    { require_protocol: true, protocols: ['http', 'https'] },
    { message: 'La URL de la imagen no es válida (debe iniciar con http:// o https://)' },
  )
  @MaxLength(500, { message: 'La URL de la imagen no puede tener más de 500 caracteres' })
  @Transform(({ value }): string | undefined =>
    typeof value == 'string' ? value.trim() || undefined : value,
  )
  readonly urlImagen?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'La unidad de medida debe ser de tipo cadena' })
  @MaxLength(30, { message: 'La unidad de medida no puede tener más de 30 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly unidadMedida?: string;

  @ApiProperty()
  @IsDefined({ message: 'El precio de compra es obligatorio' })
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El precio de compra debe ser numérico con máximo 2 decimales' },
  )
  @Min(0, { message: 'El precio de compra no puede ser negativo' })
  readonly precioCompra: number;

  @ApiProperty()
  @IsDefined({ message: 'El precio de venta es obligatorio' })
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El precio de venta debe ser numérico con máximo 2 decimales' },
  )
  @Min(0, { message: 'El precio de venta no puede ser negativo' })
  readonly precioVenta: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'El stock inicial debe ser tipo numérico entero' })
  @Min(0, { message: 'El stock inicial no puede ser menor a 0' })
  readonly stock?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'El stock mínimo debe ser tipo numérico entero' })
  @Min(0, { message: 'El stock mínimo no puede ser menor a 0' })
  readonly stockMinimo?: number;

  @ApiPropertyOptional({ description: 'Activo (true) o inactivo (false)', default: true })
  @IsOptional()
  @IsBoolean({ message: 'El estado debe ser verdadero o falso' })
  readonly estado?: boolean;
}
