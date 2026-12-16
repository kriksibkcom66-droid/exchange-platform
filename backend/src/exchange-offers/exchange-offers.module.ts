import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ExchangeOffer } from '../entities/exchange-offer.entity';
import { Item } from '../entities/item.entity';

import { ExchangeOffersService } from './exchange-offers.service';
import { ExchangeOffersController } from './exchange-offers.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ExchangeOffer, Item]),
  ],
  controllers: [ExchangeOffersController],
  providers: [ExchangeOffersService],
  exports: [ExchangeOffersService],
})
export class ExchangeOffersModule {}