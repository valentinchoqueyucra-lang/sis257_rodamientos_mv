import { Controller, Get, Param, UseGuards, Query } from '@nestjs/common';
import { PagosService } from './pagos.service';
import { QueryPagosDto } from './dto/query-pagos.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/auth-roles.decorator';
import { Rol } from '../common/enums';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR)
@Controller('pagos')
export class PagosController {
  constructor(private readonly pagosService: PagosService) {}

  @Get()
  findAll(@Query() query: QueryPagosDto) {
    return this.pagosService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.pagosService.findOne(+id);
  }
}
