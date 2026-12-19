
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Review } from '../entities/review.entity';
import { ExchangeOffer } from '../entities/exchange-offer.entity';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,

    @InjectRepository(ExchangeOffer)
    private readonly offerRepository: Repository<ExchangeOffer>,
  ) {}

  async create(dto: CreateReviewDto, userId: number) {
    const offer = await this.offerRepository.findOne({
      where: { id: dto.offerId },
      relations: {
        initiator: true,
        receiver: true,
      },
    });

    if (!offer) {
      throw new NotFoundException('Обмен не найден');
    }

    if (offer.status !== 'confirmed') {
      throw new BadRequestException(
        'Оставить отзыв можно только после завершения обмена',
      );
    }

    let author;
    let target;

    if (offer.initiator.id === userId) {
      author = offer.initiator;
      target = offer.receiver;
    } else if (offer.receiver.id === userId) {
      author = offer.receiver;
      target = offer.initiator;
    } else {
      throw new ForbiddenException(
        'Вы не участвовали в этом обмене',
      );
    }

    const existingReview = await this.reviewRepository.findOne({
      where: {
        offer: { id: dto.offerId },
        author: { id: userId },
      },
    });

    if (existingReview) {
      throw new BadRequestException(
        'Вы уже оставили отзыв об этом обмене',
      );
    }

    const review = this.reviewRepository.create({
      offer,
      author,
      target,
      rating: dto.rating,
      comment: dto.comment?.trim() || null,
    });

    const savedReview = await this.reviewRepository.save(review);

    return {
      id: savedReview.id,
      offerId: offer.id,
      authorId: author.id,
      targetId: target.id,
      rating: savedReview.rating,
      comment: savedReview.comment,
      createdAt: savedReview.createdAt,
    };
  }

  async findByUser(userId: number) {
    return this.reviewRepository
      .createQueryBuilder('review')
      .leftJoin('review.author', 'author')
      .addSelect(['author.id', 'author.name'])
      .where('review.target_id = :userId', { userId })
      .orderBy('review.created_at', 'DESC')
      .getMany();
  }
    async getUserRating(userId: number) {
    const result = await this.reviewRepository
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .addSelect('COUNT(review.id)', 'count')
      .where('review.target_id = :userId', { userId })
      .getRawOne();

    return {
      userId,
      averageRating: result.count > 0
        ? Number(Number(result.average).toFixed(2))
        : null,
      reviewsCount: Number(result.count),
    };
  }
  async findMyReviews(userId: number) {
  return this.reviewRepository.find({
    where: {
      author: { id: userId },
    },
    relations: {
      offer: true,
      target: true,
    },
    order: {
      createdAt: 'DESC',
    },
  });
}
}
