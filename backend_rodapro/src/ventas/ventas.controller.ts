import { Controller, Get, Post, Body, Param, UseGuards, Query } from '@nestjs/common';
import { VentasService } from './ventas.service';
import { CreateVentaDto } from './dto/create-venta.dto';
import { QueryVentasDto } from './dto/query-ventas.dto';
import { AnularDto } from '../common/dto/anular.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/auth-roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Rol } from '../common/enums';
import { Usuario } from '../usuarios/entities/usuario.entity';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR)
@Controller('ventas')
export class VentasController {
  constructor(private readonly ventasService: VentasService) {}

  @Post()
  create(@Body() createVentaDto: CreateVentaDto, @CurrentUser() user: Usuario) {
    return this.ventasService.create(createVentaDto, user.id);
  }

  @Get()
  findAll(@Query() query: QueryVentasDto) {
    return this.ventasService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ventasService.findOne(+id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post(':id/anular')
  anular(@Param('id') id: string, @Body() anularDto: AnularDto, @CurrentUser() user: Usuario) {
    return this.ventasService.anular(+id, anularDto.motivo, user.id);
  }
}
