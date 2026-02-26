import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { SupabaseService } from '../../supabase/supabase.service';
import { CreateProductDto } from './dto/create-product.dto';

@Injectable()
export class ProductsService {
  constructor(private supabaseService: SupabaseService) { }

  private async getIsAdmin(userId: string): Promise<boolean> {
    const supabase = this.supabaseService.getClient();
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    return profile?.role === 'admin';
  }

  async create(userId: string, dto: CreateProductDto) {
    const supabase = this.supabaseService.getClient();

    const { images, ...productData } = dto;
    const slug = dto.name.toLowerCase().replace(/\s+/g, '-');

    // 1️⃣ Insert Product
    const { data: product, error: productError } = await supabase
      .from('products')
      .insert([
        {
          ...productData,
          slug,
          user_id: userId,
        },
      ])
      .select()
      .single();

    if (productError) {
      throw new BadRequestException(productError.message);
    }

    // 2️⃣ Insert Images
    if (images && images.length > 0) {
      const imagesToInsert = images.map((url) => ({
        product_id: product.id,
        image_url: url,
      }));

      const { error: imagesError } = await supabase
        .from('product_images')
        .insert(imagesToInsert);

      if (imagesError) {
        await supabase.from('products').delete().eq('id', product.id);
        throw new BadRequestException(`Product creation failed: ${imagesError.message}`);
      }
    }

    return this.findOne(product.id, userId);
  }

  async findAll(query: any, userId: string) {
    const isAdmin = await this.getIsAdmin(userId);
    const supabase = this.supabaseService.getClient();

    let request = supabase
      .from('products')
      .select('*, product_images(*), profiles(*)');

    if (!isAdmin) {
      request = request.eq('is_active', true);
    } else if (query.is_active !== undefined) {
      request = request.eq('is_active', query.is_active === 'true');
    }

    if (query.category) request = request.eq('category', query.category);
    if (query.minPrice) request = request.gte('price', Number(query.minPrice));
    if (query.maxPrice) request = request.lte('price', Number(query.maxPrice));
    if (query.stock) request = request.gte('stock', Number(query.stock));

    if (query.keyword) {
      request = request.or(
        `name.ilike.%${query.keyword}%,description.ilike.%${query.keyword}%`,
      );
    }

    request = request.order('created_at', { ascending: false });

    const { data, error } = await request;

    if (error) throw new BadRequestException(error.message);

    return {
      success: true,
      message: 'Products fetched successfully',
      total: data.length,
      data,
    };
  }

  async findOne(id: string, userId: string) {
    const isAdmin = await this.getIsAdmin(userId);
    const supabase = this.supabaseService.getClient();

    let request = supabase
      .from('products')
      .select('*, product_images(*), profiles(*)')
      .eq('id', id);

    if (!isAdmin) {
      request = request.eq('is_active', true);
    }

    const { data, error } = await request.single();

    if (error || !data) {
      throw new NotFoundException('Product not found or inactive');
    }

    return {
      success: true,
      data,
    };
  }

  async getMyProducts(userId: string) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('products')
      .select('*, product_images(*), profiles(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new BadRequestException(error.message);

    return {
      success: true,
      total: data.length,
      data,
    };
  }

  async deactivate(id: string, userId: string) {
    const isAdmin = await this.getIsAdmin(userId);
    const supabase = this.supabaseService.getClient();

    let request = supabase
      .from('products')
      .update({ is_active: false })
      .eq('id', id);

    if (!isAdmin) {
      request = request.eq('user_id', userId);
    }

    const { data, error } = await request.select().single();

    if (error || !data) {
      throw new NotFoundException('Product not found or unauthorized');
    }

    return {
      success: true,
      message: 'Product deactivated',
    };
  }

  async restore(id: string, userId: string) {
    const isAdmin = await this.getIsAdmin(userId);
    const supabase = this.supabaseService.getClient();

    let request = supabase
      .from('products')
      .update({ is_active: true })
      .eq('id', id);

    if (!isAdmin) {
      request = request.eq('user_id', userId);
    }

    const { data, error } = await request.select().single();

    if (error || !data) {
      throw new NotFoundException('Product not found or unauthorized');
    }

    return {
      success: true,
      message: 'Product restored',
    };
  }

  async permanentDelete(id: string, userId: string) {
    const isAdmin = await this.getIsAdmin(userId);
    const supabase = this.supabaseService.getClient();

    let checkRequest = supabase
      .from('products')
      .select('id, is_active, user_id')
      .eq('id', id);

    if (!isAdmin) {
      checkRequest = checkRequest.eq('user_id', userId);
    }

    const { data: product, error: checkError } = await checkRequest.single();

    if (checkError || !product) {
      throw new NotFoundException('Product not found or unauthorized');
    }

    if (product.is_active) {
      throw new BadRequestException('Product must be deactivated before permanent delete');
    }

    const { error } = await supabase.from('products').delete().eq('id', id);

    if (error) throw new BadRequestException(error.message);

    return {
      success: true,
      message: 'Product permanently deleted',
    };
  }
}
