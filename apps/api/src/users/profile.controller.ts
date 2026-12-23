import { BadRequestException, Body, Controller, Inject, ParseFilePipe, Patch, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { validateImage, ImageTooLargeError, ImageTypeMismatchError, UnsupportedImageError } from '../media/image-validator';
import { MEDIA_STORAGE_PROVIDER, type MediaStorageProvider } from '../media/media.types';
import { ConfigService } from '@nestjs/config';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, JwtPayload } from '../common/decorators/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@ApiTags('customer-profile')
@ApiCookieAuth('access_token')
@Controller('me/profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(
    private readonly users: UsersService,
    @Inject(MEDIA_STORAGE_PROVIDER) private readonly storage: MediaStorageProvider,
    private readonly config: ConfigService,
  ) {}

  @Patch()
  @ApiOperation({ summary: 'Update the authenticated customer profile name' })
  update(@CurrentUser() user: JwtPayload, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(user.sub, dto.fullName, dto.phone);
  }

  @Post('avatar')
  @ApiOperation({ summary: 'Upload a profile photo for the authenticated user' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async uploadAvatar(@CurrentUser() user: JwtPayload, @UploadedFile(new ParseFilePipe({ fileIsRequired: true })) file: Express.Multer.File) {
    let validated;
    try {
      validated = await validateImage(file.buffer, file.mimetype, this.config.get<number>('app.mediaMaxImageDimensionPx', 8000));
    } catch (error) {
      if (error instanceof UnsupportedImageError || error instanceof ImageTypeMismatchError || error instanceof ImageTooLargeError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
    const uploaded = await this.storage.upload({ buffer: file.buffer, ext: validated.ext, mimeType: validated.mimeType });
    return this.users.updateAvatar(user.sub, uploaded.url);
  }
}
