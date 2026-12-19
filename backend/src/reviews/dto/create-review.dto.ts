
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReviewDto {
  @ApiProperty({ example: 1, description: 'ID завершённого обмена' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  offerId: number;

  @ApiProperty({ example: 5, description: 'Оценка от 1 до 5' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiPropertyOptional({ example: 'Всё прошло отлично!' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}
