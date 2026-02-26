import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  Query,
  Param,
  ParseUUIDPipe,
  Delete,
  Patch,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { User } from '../../common/decorators/user.decorator';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) { }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'user')
  async create(@Body() dto: CreateProductDto, @User('id') userId: string) {
    return this.productsService.create(userId, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(@Query() query: any, @User('id') userId: string) {
    return this.productsService.findAll(query, userId);
  }

  @Get('my-products')
  @UseGuards(JwtAuthGuard)
  async getMyProducts(@User('id') userId: string) {
    return this.productsService.getMyProducts(userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id', new ParseUUIDPipe()) id: string, @User('id') userId: string) {
    return this.productsService.findOne(id, userId);
  }

  @Patch(':id/deactivate')
  @UseGuards(JwtAuthGuard)
  async deactivate(@Param('id', new ParseUUIDPipe()) id: string, @User('id') userId: string) {
    return this.productsService.deactivate(id, userId);
  }

  @Patch(':id/restore')
  @UseGuards(JwtAuthGuard)
  async restore(@Param('id', new ParseUUIDPipe()) id: string, @User('id') userId: string) {
    return this.productsService.restore(id, userId);
  }

  @Delete(':id/permanent')
  @UseGuards(JwtAuthGuard)
  async permanentDelete(@Param('id', new ParseUUIDPipe()) id: string, @User('id') userId: string) {
    return this.productsService.permanentDelete(id, userId);
  }
}
