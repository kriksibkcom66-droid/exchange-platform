
import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
} from '@nestjs/common';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';

@ApiTags('Отзывы')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Оставить отзыв после обмена' })
  create(
    @Body() dto: CreateReviewDto,
    @Request() req: { user: { id: number } },
  ) {
    return this.reviewsService.create(dto, req.user.id);
  }

  @Get('my')
  @ApiOperation({ summary: 'Получить мои оставленные отзывы' })
  findMy(@Request() req: { user: { id: number } }) {
    return this.reviewsService.findMyReviews(req.user.id);
  }
  @Get('user/:userId')
  @ApiOperation({ summary: 'Получить отзывы пользователя' })
  findByUser(
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.reviewsService.findByUser(userId);
  }
  @Get('user/:userId/rating')
  @ApiOperation({ summary: 'Получить рейтинг пользователя' })
  getUserRating(
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.reviewsService.getUserRating(userId);
  }
  
}
