import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class CambiarClaveDto {
  @ApiProperty()
  @IsNotEmpty({ message: 'La clave actual es obligatoria' })
  @IsString({ message: 'La clave actual debe ser de tipo cadena' })
  readonly claveActual: string;

  @ApiProperty()
  @IsNotEmpty({ message: 'La clave nueva es obligatoria' })
  @IsString({ message: 'La clave nueva debe ser de tipo cadena' })
  @MinLength(6, { message: 'La clave nueva debe tener al menos 6 caracteres' })
  @MaxLength(72, { message: 'La clave nueva no puede tener más de 72 caracteres' })
  readonly claveNueva: string;
}
