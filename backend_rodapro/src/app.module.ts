import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuariosModule } from './usuarios/usuarios.module';
import { AuthModule } from './auth/auth.module';
import { CategoriasModule } from './categorias/categorias.module';
import { ProductosModule } from './productos/productos.module';
import { ClientesModule } from './clientes/clientes.module';
import { ProveedoresModule } from './proveedores/proveedores.module';
import { ComprasModule } from './compras/compras.module';
import { VentasModule } from './ventas/ventas.module';
import { PagosModule } from './pagos/pagos.module';
import { MovimientosInventarioModule } from './movimientos-inventario/movimientos-inventario.module';
import { ReportesModule } from './reportes/reportes.module';
import { CatalogoModule } from './catalogo/catalogo.module';

function resolveDbSsl(): boolean | { rejectUnauthorized: boolean } {
  const dbHost = process.env.DB_HOST ?? 'localhost';
  const disableSsl =
    process.env.DB_SSL === 'false' ||
    ['localhost', '127.0.0.1', 'db-rodapro'].includes(dbHost);

  return disableSsl ? false : { rejectUnauthorized: false };
}

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: Number.parseInt(process.env.DB_PORT ?? '5432', 10),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true,
      autoLoadEntities: true,
      ssl: resolveDbSsl(),
    }),
    UsuariosModule,
    AuthModule,
    CategoriasModule,
    ProductosModule,
    ClientesModule,
    ProveedoresModule,
    ComprasModule,
    VentasModule,
    PagosModule,
    MovimientosInventarioModule,
    ReportesModule,
    CatalogoModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}