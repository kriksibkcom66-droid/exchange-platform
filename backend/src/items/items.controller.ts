
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  UseGuards,
  Request,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';

import {
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
  ApiBody,
  ApiConsumes,
} from '@nestjs/swagger';

import { ItemsService } from './items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { QueryItemsDto } from './dto/query-items.dto';

const imageStorage = diskStorage({
  destination: './uploads',
  filename: (req, file, callback) => {
    const uniqueName =
      `${Date.now()}-${Math.round(Math.random() * 1e9)}` +
      extname(file.originalname).toLowerCase();

    callback(null, uniqueName);
  },
});

const imageFileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  callback: (error: Error | null, acceptFile: boolean) => void,
) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (!allowedTypes.includes(file.mimetype)) {
    return callback(
      new BadRequestException('Разрешены только JPEG, PNG и WebP'),
      false,
    );
  }

  callback(null, true);
};

const imageUploadOptions = {
  storage: imageStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
};

@ApiTags('Объявления')
@Controller('items')
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Get()
  @ApiOperation({ summary: 'Получить список объявлений' })
  findAll(@Query() query: QueryItemsDto) {
    return this.itemsService.findAll(query);
  }
  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Получить мои объявления' })
  findMy(@Request() req: { user: { id: number } }) {
    return this.itemsService.findMy(req.user.id);
  }
  @Get(':id')
  @ApiOperation({ summary: 'Получить объявление по ID' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.itemsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('image', imageUploadOptions))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Создать объявление с изображением' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          example: 'iPhone 13',
        },
        description: {
          type: 'string',
          example: 'Телефон в хорошем состоянии',
        },
        categoryId: {
          type: 'integer',
          example: 1,
        },
        image: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['title', 'categoryId'],
    },
  })
  create(
    @Body() dto: CreateItemDto,
    @UploadedFile() file: Express.Multer.File,
    @Request() req: { user: { id: number } },
  ) {
    return this.itemsService.create(dto, req.user.id, file);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('image', imageUploadOptions))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Редактировать своё объявление (в том числе заменить фото)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string', example: 'iPhone 13' },
        description: { type: 'string' },
        categoryId: { type: 'integer', example: 1 },
        image: {
          type: 'string',
          format: 'binary',
          description: 'Новое фото (JPEG, PNG, WebP, до 5 МБ). Заменяет старое',
        },
      },
    },
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateItemDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Request() req: { user: { id: number } },
  ) {
    return this.itemsService.update(id, req.user.id, dto, file);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Удалить объявление (владелец или модератор)' })
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('user', 'moderator')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Удалить объявление (владелец или модератор)' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id: number; role: string } },
  ) {
    return this.itemsService.remove(id, req.user.id, req.user.role);
  }
}
