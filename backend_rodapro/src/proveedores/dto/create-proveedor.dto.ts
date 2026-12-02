import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateProveedorDto {
  @ApiProperty()
  @IsNotEmpty({ message: 'El nombre de la empresa es obligatorio' })
  @IsString({ message: 'El nombre de la empresa debe ser de tipo cadena' })
  @MaxLength(150, { message: 'El nombre de la empresa no puede tener más de 150 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly nombreEmpresa: string;

  @ApiProperty()
  @IsNotEmpty({ message: 'El NIT es obligatorio' })
  @IsString({ message: 'El NIT debe ser de tipo cadena' })
  @MaxLength(30, { message: 'El NIT no puede tener más de 30 caracteres' })
  @Matches(/^[A-Z0-9][A-Z0-9-]{2,29}$/, {
    message: 'El NIT solo admite letras, números y guion (mínimo 3 caracteres)',
  })
  @Transform(({ value }): string | undefined =>
    typeof value == 'string' ? value.trim().toUpperCase() : value,
  )
  readonly nit: string;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'El email debe ser de tipo cadena' })
  @IsEmail({}, { message: 'El email debe ser un correo electrónico válido' })
  @MaxLength(120, { message: 'El email no puede tener más de 120 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly email?: string;

  @ApiPropertyOptional({ description: 'Activo (true) o inactivo (false)', default: true })
  @IsOptional()
  @IsBoolean({ message: 'El estado debe ser verdadero o falso' })
  readonly estado?: boolean;
}
