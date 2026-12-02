import { Controller, Get, Post, Body, Param, UseGuards, Query } from '@nestjs/common';
import { ComprasService } from './compras.service';
import { CreateCompraDto } from './dto/create-compra.dto';
import { QueryComprasDto } from './dto/query-compras.dto';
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
@Roles(Rol.ADMINISTRADOR, Rol.ALMACENERO)
@Controller('compras')
export class ComprasController {
  constructor(private readonly comprasService: ComprasService) {}

  @Post()
  create(@Body() createCompraDto: CreateCompraDto, @CurrentUser() user: Usuario) {
    return this.comprasService.create(createCompraDto, user.id);
  }

  @Get()
  findAll(@Query() query: QueryComprasDto) {
    return this.comprasService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.comprasService.findOne(+id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post(':id/anular')
  anular(@Param('id') id: string, @Body() anularDto: AnularDto, @CurrentUser() user: Usuario) {
    return this.comprasService.anular(+id, anularDto.motivo, user.id);
  }
}
