
import {
  IsInt,
  IsNotEmpty,
  Min,
} from 'class-validator';

import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateExchangeOfferDto {
  @ApiProperty({ example: 1, description: 'ID предлагаемой вещи' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  offeredItemId: number;

  @ApiProperty({ example: 2, description: 'ID вещи, которую пользователь хочет получить' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  requestedItemId: number;
}
