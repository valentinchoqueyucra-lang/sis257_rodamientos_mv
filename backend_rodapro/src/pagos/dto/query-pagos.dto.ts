import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { MetodoPago } from '../../common/enums';

export class QueryPagosDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: MetodoPago })
  @IsOptional()
  @IsEnum(MetodoPago)
  metodoPago?: MetodoPago;

  @ApiPropertyOptional({
    enum: ['VENTA', 'COMPRA'],
    description: 'Cobros (VENTA) o pagos a proveedores (COMPRA)',
  })
  @IsOptional()
  @IsEnum(['VENTA', 'COMPRA'])
  tipo?: 'VENTA' | 'COMPRA';

  @ApiPropertyOptional({ description: 'AAAA-MM-DD' })
  @IsOptional()
  @IsDateString()
  desde?: string;

  @ApiPropertyOptional({ description: 'AAAA-MM-DD' })
  @IsOptional()
  @IsDateString()
  hasta?: string;
}
