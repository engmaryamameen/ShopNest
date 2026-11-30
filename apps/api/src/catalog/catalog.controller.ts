import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiCookieAuth, ApiParam } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CatalogService } from './catalog.service';
import { ProductContentService } from './product-content.service';
import { ProductContentDto } from './dto/product-content.dto';
import { ProductVariantDto } from './dto/product-variant.dto';
import { AdminProductQueryDto } from './dto/admin-product-query.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { ReorderCategoriesDto } from './dto/reorder-categories.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { DiscoverProductsDto } from './dto/discover-products.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Audit } from '../audit/audit.decorator';
import { PublicPageQueryDto } from '../common/dto/public-page-query.dto';

@ApiTags('catalog')
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService, private readonly content: ProductContentService) {}

  @Get('products/discover')
  @ApiOperation({ summary: 'Browse products with filters and cursor pagination' })
  discoverProducts(@Query() query: DiscoverProductsDto) {
    return this.catalog.discoverProducts(query);
  }

  @Get('products/filter-options')
  @ApiOperation({ summary: 'List sellers available in the storefront' })
  productFilterOptions() {
    return this.catalog.productFilterOptions();
  }

  @Get('products/featured-offers')
  @ApiOperation({ summary: 'Preview available discounted products across catalog categories' })
  featuredOffers() {
    return this.catalog.featuredOffers();
  }

  @Get('products/limited-time-deals')
  @ApiOperation({ summary: 'List active timed deals ordered by expiry' })
  limitedTimeDeals(@Query() query: PublicPageQueryDto) {
    return this.catalog.listLimitedTimeDeals(query.page, query.limit);
  }

  @Get('products/best-sellers')
  @ApiOperation({ summary: 'List in-stock products ranked by paid and pay-on-fulfilment orders, excluding cancelled and refunded items' })
  bestSellers(@Query() query: PublicPageQueryDto) {
    return this.catalog.listBestSellers(query.page, query.limit);
  }

  @Get('products/specials')
  @ApiOperation({ summary: 'List in-stock products with reduced-price seller offers' })
  specials(@Query() query: PublicPageQueryDto) {
    return this.catalog.listSpecials(query.page, query.limit);
  }

  @Get('brands')
  @ApiOperation({ summary: 'List all brands' })
  listBrands() {
    return this.catalog.listBrands();
  }

  @Get('brands/storefront')
  @ApiOperation({ summary: 'List brands with available storefront products and counts' })
  listStorefrontBrands() {
    return this.catalog.listStorefrontBrands();
  }

  @Post('categories')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_CATEGORY_CREATE', targetType: 'Category', idSource: 'body:id' })
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: '[Admin] Create a category' })
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.catalog.createCategory(dto);
  }

  @Get('categories')
  @ApiOperation({ summary: 'List all categories' })
  listCategories() {
    return this.catalog.listCategories();
  }

  @Get('categories/recent-subcategories')
  @ApiOperation({ summary: 'Rank active subcategories by their latest published product' })
  recentSubcategories() {
    return this.catalog.listRecentSubcategories();
  }

  @Get('categories/:slug/promotion')
  @ApiOperation({ summary: 'Current attainable savings across a category and its descendants' })
  categoryPromotion(@Param('slug') slug: string) {
    return this.catalog.categoryPromotion(slug);
  }

  @Get('admin/categories')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: '[Admin] List categories with direct product assignment counts' })
  listAdminCategories() {
    return this.catalog.listAdminCategories();
  }

  @Patch('categories/:id')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_CATEGORY_UPDATE', targetType: 'Category' })
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: '[Admin] Update a category name/slug' })
  @ApiParam({ name: 'id', description: 'Category UUID' })
  updateCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.catalog.updateCategory(id, dto);
  }

  @Post('categories/reorder')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_CATEGORY_UPDATE', targetType: 'Category', idSource: 'body:id' })
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: '[Admin] Reorder direct siblings atomically' })
  reorderCategories(@Body() dto: ReorderCategoriesDto) {
    return this.catalog.reorderCategories(dto);
  }

  @Delete('categories/:id')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_CATEGORY_DELETE', targetType: 'Category' })
  @ApiCookieAuth('access_token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '[Admin] Delete a category (rejected if any products reference it)' })
  @ApiParam({ name: 'id', description: 'Category UUID' })
  deleteCategory(@Param('id') id: string) {
    return this.catalog.deleteCategory(id);
  }

  @Post('products')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_PRODUCT_CREATE', targetType: 'Product', idSource: 'body:id' })
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: '[Admin] Create a product' })
  createProduct(@Body() dto: CreateProductDto) {
    return this.catalog.createProduct(dto);
  }

  @Get('admin/products')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: '[Admin] List all products including archived' })
  listAllProducts() {
    return this.catalog.listAllProducts();
  }

  @Get('admin/products/page')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  adminProductPage(@Query() query: AdminProductQueryDto) {
    return this.catalog.adminProductPage(query);
  }

  @Get('admin/products/:id/images')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  getProductImages(@Param('id') id: string) {
    return this.catalog.getProductImages(id);
  }

  @Get('admin/products/:id/details')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  getProductDetails(@Param('id') id: string) {
    return this.catalog.getAdminProductDetails(id);
  }

  @Get('admin/products/:id/content')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  adminContent(@Param('id') id: string) { return this.content.adminContent(id); }

  @Post('admin/products/:id/content/backfill')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_PRODUCT_UPDATE', targetType: 'Product' })
  backfillContent(@Param('id') id: string) { return this.content.backfill(id); }

  @Post('admin/products/:id/content/remap')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_PRODUCT_UPDATE', targetType: 'Product' })
  remapContent(@Param('id') id: string) { return this.content.remapSources(id); }

  @Post('admin/products/:id/content')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_PRODUCT_UPDATE', targetType: 'Product' })
  createContent(@Param('id') id: string, @Body() dto: ProductContentDto) { return this.content.save(id, dto); }

  @Patch('admin/products/:id/content/:attributeId')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_PRODUCT_UPDATE', targetType: 'Product' })
  updateContent(@Param('id') id: string, @Param('attributeId') attributeId: string, @Body() dto: ProductContentDto) { return this.content.save(id, dto, attributeId); }

  @Delete('admin/products/:id/content/:attributeId')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_PRODUCT_UPDATE', targetType: 'Product' })
  deleteContent(@Param('id') id: string, @Param('attributeId') attributeId: string) { return this.content.remove(id, attributeId); }

  @Post('admin/products/:id/content/:attributeId/restore')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_PRODUCT_UPDATE', targetType: 'Product' })
  restoreContent(@Param('id') id: string, @Param('attributeId') attributeId: string) { return this.content.restore(id, attributeId); }

  @Post('admin/products/:id/variants')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  createVariant(@Param('id') id: string, @Body() dto: ProductVariantDto) {
    return this.catalog.saveVariant(id, dto);
  }

  @Patch('admin/products/:id/variants/:variantId')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  updateVariant(
    @Param('id') id: string,
    @Param('variantId') variantId: string,
    @Body() dto: ProductVariantDto,
  ) {
    return this.catalog.saveVariant(id, dto, variantId);
  }

  @Get('products')
  @ApiOperation({ summary: 'List products (supports full-text search and category filter)' })
  listProducts(@Query() query: ProductQueryDto) {
    return this.catalog.listProducts(query);
  }

  @Get('products/:slug/recommendations')
  @ApiOperation({ summary: 'Related products and other products from the same seller' })
  productRecommendations(@Param('slug') slug: string) {
    return this.catalog.getProductRecommendations(slug);
  }

  @Get('products/:slug')
  @ApiOperation({ summary: 'Get product by slug' })
  @ApiParam({ name: 'slug', example: 'wireless-headphones' })
  getProductBySlug(@Param('slug') slug: string) {
    return this.catalog.getProductBySlug(slug);
  }

  @Patch('products/:id')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_PRODUCT_UPDATE', targetType: 'Product' })
  @ApiCookieAuth('access_token')
  @ApiOperation({ summary: '[Admin] Update a product' })
  updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.catalog.updateProduct(id, dto);
  }

  @Delete('products/:id')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN)
  @Audit({ action: 'ADMIN_PRODUCT_ARCHIVE', targetType: 'Product' })
  @ApiCookieAuth('access_token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: '[Admin] Archive a product (soft-delete; physical deletion is never performed)',
  })
  archiveProduct(@Param('id') id: string) {
    return this.catalog.archiveProduct(id);
  }
}
