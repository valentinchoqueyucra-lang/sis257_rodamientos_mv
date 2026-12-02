import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateProductoDto } from './create-producto.dto';

/** El stock solo cambia con compras, ventas o ajustes de inventario. */
export class UpdateProductoDto extends PartialType(
  OmitType(CreateProductoDto, ['stock'] as const),
) {}
