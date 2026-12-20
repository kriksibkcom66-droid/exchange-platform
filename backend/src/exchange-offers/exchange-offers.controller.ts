
import {
    Controller,
    Post,
    Get,
    Body,
    UseGuards,
    Request,
    Patch,
    Param,
    ParseIntPipe,
} from '@nestjs/common';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateExchangeOfferDto } from './dto/create-exchange-offer.dto';
import { ExchangeOffersService } from './exchange-offers.service';

@ApiTags('Предложения обмена')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('exchange-offers')
export class ExchangeOffersController {
  constructor(
    private readonly exchangeOffersService: ExchangeOffersService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Создать предложение обмена' })
  create(
    @Body() dto: CreateExchangeOfferDto,
    @Request() req: { user: { id: number } },
  ) {
    return this.exchangeOffersService.create(dto, req.user.id);
  }

  @Get('my')
  @ApiOperation({ summary: 'Получить мои предложения обмена' })
  findMy(@Request() req: { user: { id: number } }) {
    return this.exchangeOffersService.findMy(req.user.id);
  }
    @Patch(':id/accept')
    @ApiOperation({ summary: 'Принять входящее предложение (только получатель)' })
    accept(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id: number } },
    ) {
    return this.exchangeOffersService.accept(id, req.user.id);
    }

    @Patch(':id/reject')
    @ApiOperation({ summary: 'Отклонить входящее предложение (только получатель)' })
    reject(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id: number } },
    ) {
    return this.exchangeOffersService.reject(id, req.user.id);
    }

    @Patch(':id/confirm')
    @ApiOperation({ summary: 'Подтвердить обмен (каждый участник; обмен завершается после обоих подтверждений)' })
    confirm(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id: number } },
    ) {
    return this.exchangeOffersService.confirm(id, req.user.id);
    }
    
}
