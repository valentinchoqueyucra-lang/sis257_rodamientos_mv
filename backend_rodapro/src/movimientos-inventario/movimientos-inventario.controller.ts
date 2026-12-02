import { Controller, Get, Post, Body, Param, UseGuards, Query } from '@nestjs/common';
import { MovimientosInventarioService } from './movimientos-inventario.service';
import { AjusteInventarioDto } from './dto/ajuste-inventario.dto';
import { QueryMovimientosDto } from './dto/query-movimientos.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/auth-roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Rol } from '../common/enums';
import { Usuario } from '../usuarios/entities/usuario.entity';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMINISTRADOR, Rol.ALMACENERO)
@Controller('movimientos-inventario')
export class MovimientosInventarioController {
  constructor(private readonly movimientosInventarioService: MovimientosInventarioService) {}

  @Post('ajuste')
  ajustar(@Body() ajusteInventarioDto: AjusteInventarioDto, @CurrentUser() user: Usuario) {
    return this.movimientosInventarioService.ajustar(ajusteInventarioDto, user.id);
  }

  @Get()
  findAll(@Query() query: QueryMovimientosDto) {
    return this.movimientosInventarioService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.movimientosInventarioService.findOne(+id);
  }
}
