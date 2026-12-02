import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CatalogoService } from './catalogo.service';
import { QueryCatalogoDto } from './dto/query-catalogo.dto';
import { Public } from '../auth/decorators/auth-public.decorator';

/** Endpoints abiertos (sin JWT) para la vista pública del cliente. */
@ApiTags('catalogo')
@Public()
@Controller('catalogo')
export class CatalogoController {
  constructor(private readonly catalogoService: CatalogoService) {}

  @Get('tienda')
  tienda() {
    return this.catalogoService.tienda();
  }

  @Get('categorias')
  categorias() {
    return this.catalogoService.categorias();
  }

  @Get('productos')
  productos(@Query() query: QueryCatalogoDto) {
    return this.catalogoService.productos(query);
  }
}
