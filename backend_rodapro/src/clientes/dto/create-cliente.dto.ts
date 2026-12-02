import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsEnum,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { TipoDocumento } from '../../common/enums';

export class CreateClienteDto {
  @ApiProperty()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString({ message: 'El nombre debe ser de tipo cadena' })
  @MaxLength(100, { message: 'El nombre no puede tener más de 100 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly nombre: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'El apellido debe ser de tipo cadena' })
  @MaxLength(100, { message: 'El apellido no puede tener más de 100 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly apellido?: string;

  @ApiPropertyOptional({ enum: TipoDocumento })
  @IsOptional()
  @IsEnum(TipoDocumento, { message: 'El tipo de documento no es válido' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly tipoDocumento?: string;

  @ApiProperty()
  @IsNotEmpty({ message: 'El documento (CI/NIT) es obligatorio' })
  @IsString({ message: 'El documento (CI/NIT) debe ser de tipo cadena' })
  @MaxLength(30, { message: 'El documento (CI/NIT) no puede tener más de 30 caracteres' })
  @Matches(/^[A-Z0-9][A-Z0-9-]{2,29}$/, {
    message: 'El documento solo admite letras, números y guion (mínimo 3 caracteres)',
  })
  @Transform(({ value }): string | undefined =>
    typeof value == 'string' ? value.trim().toUpperCase() : value,
  )
  readonly ciNit: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'El teléfono debe ser de tipo cadena' })
  @MaxLength(30, { message: 'El teléfono no puede tener más de 30 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly telefono?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'La dirección debe ser de tipo cadena' })
  @MaxLength(255, { message: 'La dirección no puede tener más de 255 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly direccion?: string;

  @ApiPropertyOptional({ description: 'Activo (true) o inactivo (false)', default: true })
  @IsOptional()
  @IsBoolean({ message: 'El estado debe ser verdadero o falso' })
  readonly estado?: boolean;
}
