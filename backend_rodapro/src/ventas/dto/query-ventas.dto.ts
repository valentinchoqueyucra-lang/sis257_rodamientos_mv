import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { EstadoDocumento } from '../../common/enums';

export class QueryVentasDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: EstadoDocumento })
  @IsOptional()
  @IsEnum(EstadoDocumento)
  estadoDocumento?: EstadoDocumento;

  @ApiPropertyOptional({ description: 'AAAA-MM-DD' })
  @IsOptional()
  @IsDateString()
  desde?: string;

  @ApiPropertyOptional({ description: 'AAAA-MM-DD' })
  @IsOptional()
  @IsDateString()
  hasta?: string;
}
