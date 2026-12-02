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
  MinLength,
} from 'class-validator';
import { Rol } from '../../common/enums';

export class CreateUsuarioDto {
  @ApiProperty()
  @IsNotEmpty({ message: 'El nombre completo es obligatorio' })
  @IsString({ message: 'El nombre completo debe ser de tipo cadena' })
  @MaxLength(120, { message: 'El nombre completo no puede tener más de 120 caracteres' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly nombreCompleto: string;

  @ApiProperty()
  @IsNotEmpty({ message: 'El usuario es obligatorio' })
  @IsString({ message: 'El usuario debe ser de tipo cadena' })
  @MinLength(4, { message: 'El usuario debe tener al menos 4 caracteres' })
  @MaxLength(20, { message: 'El usuario no puede tener más de 20 caracteres' })
  @Matches(/^[A-Za-z0-9_.-]+$/, {
    message: 'El usuario solo admite letras, números, punto, guion y guion bajo',
  })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly usuario: string;

  @ApiProperty({ enum: Rol })
  @IsNotEmpty({ message: 'El rol es obligatorio' })
  @IsEnum(Rol, { message: 'El rol no es válido' })
  @Transform(({ value }): string | undefined => (typeof value == 'string' ? value.trim() : value))
  readonly rol: string;

  @ApiPropertyOptional({ description: 'Activo (true) o inactivo (false)', default: true })
  @IsOptional()
  @IsBoolean({ message: 'El estado debe ser verdadero o falso' })
  readonly estado?: boolean;
}
