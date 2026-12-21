
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

import { ExchangeOffer } from '../entities/exchange-offer.entity';
import { Item } from '../entities/item.entity';
import { CreateExchangeOfferDto } from './dto/create-exchange-offer.dto';

@Injectable()
export class ExchangeOffersService {
  constructor(
    @InjectRepository(ExchangeOffer)
    private readonly offerRepository: Repository<ExchangeOffer>,

    @InjectRepository(Item)
    private readonly itemRepository: Repository<Item>,

    private readonly dataSource: DataSource,
  ) {}

  // Создание предложения обмена
  async create(dto: CreateExchangeOfferDto, userId: number) {
    if (dto.offeredItemId === dto.requestedItemId) {
      throw new BadRequestException(
        'Нельзя обменять вещь на саму себя',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const ids = [
        dto.offeredItemId,
        dto.requestedItemId,
      ].sort((a, b) => a - b);

      // Блокируем обе вещи на время создания предложения.
      for (const id of ids) {
        const lockedItem = await manager.findOne(Item, {
          where: { id },
          lock: { mode: 'pessimistic_write' },
        });

        if (!lockedItem) {
          throw new NotFoundException(
            `Вещь с ID ${id} не найдена`,
          );
        }
      }

      // Получаем вещи вместе с владельцами.
      const offeredItem = await manager.findOne(Item, {
        where: { id: dto.offeredItemId },
        relations: { owner: true },
      });

      const requestedItem = await manager.findOne(Item, {
        where: { id: dto.requestedItemId },
        relations: { owner: true },
      });

      if (!offeredItem || !requestedItem) {
        throw new NotFoundException(
          'Одна из вещей не найдена',
        );
      }

      if (offeredItem.owner.id !== userId) {
        throw new ForbiddenException(
          'Вы можете предлагать только свои вещи',
        );
      }

      if (requestedItem.owner.id === userId) {
        throw new BadRequestException(
          'Нельзя предложить обмен своей вещи на свою',
        );
      }

      if (
        offeredItem.status !== 'available' ||
        requestedItem.status !== 'available'
      ) {
        throw new BadRequestException(
          'Одна из вещей уже недоступна для обмена',
        );
      }

      // Проверяем активные предложения.
      const existingOffer = await manager
        .createQueryBuilder(ExchangeOffer, 'offer')
        .where('offer.status IN (:...statuses)', {
          statuses: ['pending', 'accepted'],
        })
        .andWhere(
          '(offer.offered_item_id IN (:...ids) OR offer.requested_item_id IN (:...ids))',
          { ids },
        )
        .getOne();

      if (existingOffer) {
        throw new BadRequestException(
          'Одна из вещей уже участвует в другом предложении обмена',
        );
      }

      const offer = manager.create(ExchangeOffer, {
        initiator: offeredItem.owner,
        receiver: requestedItem.owner,
        offeredItem,
        requestedItem,
        status: 'pending',
        initiatorConfirmed: false,
        receiverConfirmed: false,
      });

      return manager.save(ExchangeOffer, offer);
    });
  }

  // Получение входящих и исходящих предложений
  async findMy(userId: number) {
    return this.offerRepository
      .createQueryBuilder('offer')
      .leftJoinAndSelect('offer.initiator', 'initiator')
      .leftJoinAndSelect('offer.receiver', 'receiver')
      .leftJoinAndSelect('offer.offeredItem', 'offeredItem')
      .leftJoinAndSelect('offer.requestedItem', 'requestedItem')
      .where(
        'initiator.id = :userId OR receiver.id = :userId',
        { userId },
      )
      .orderBy('offer.id', 'DESC')
      .getMany();
  }

  // Принятие предложения
  async accept(offerId: number, userId: number) {
    return this.dataSource.transaction(async (manager) => {
      const offer = await manager.findOne(ExchangeOffer, {
        where: { id: offerId },
        relations: {
          receiver: true,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!offer) {
        throw new NotFoundException(
          'Предложение не найдено',
        );
      }

      if (offer.receiver.id !== userId) {
        throw new ForbiddenException(
          'Вы не можете принять это предложение',
        );
      }

      if (offer.status !== 'pending') {
        throw new BadRequestException(
          'Предложение уже обработано',
        );
      }

      const fullOffer = await manager.findOne(ExchangeOffer, {
        where: { id: offerId },
        relations: {
          offeredItem: true,
          requestedItem: true,
        },
      });

      if (!fullOffer) {
        throw new NotFoundException(
          'Предложение не найдено',
        );
      }

      if (
        fullOffer.offeredItem.status !== 'available' ||
        fullOffer.requestedItem.status !== 'available'
      ) {
        throw new BadRequestException(
          'Одна из вещей уже недоступна',
        );
      }

      offer.status = 'accepted';

      return manager.save(ExchangeOffer, offer);
    });
  }

  // Отклонение предложения
  async reject(offerId: number, userId: number) {
    return this.dataSource.transaction(async (manager) => {
      const offer = await manager.findOne(ExchangeOffer, {
        where: { id: offerId },
        relations: {
          receiver: true,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!offer) {
        throw new NotFoundException(
          'Предложение не найдено',
        );
      }

      if (offer.receiver.id !== userId) {
        throw new ForbiddenException(
          'Вы не можете отклонить это предложение',
        );
      }

      if (offer.status !== 'pending') {
        throw new BadRequestException(
          'Предложение уже обработано',
        );
      }

      offer.status = 'rejected';

      return manager.save(ExchangeOffer, offer);
    });
  }

  // Подтверждение обмена двумя сторонами
  async confirm(offerId: number, userId: number) {
    return this.dataSource.transaction(async (manager) => {
      // Блокируем предложение.
      const offer = await manager.findOne(ExchangeOffer, {
        where: { id: offerId },
        relations: {
          receiver: true,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!offer) {
        throw new NotFoundException(
          'Предложение не найдено',
        );
      }

      const participants = await manager.findOne(
        ExchangeOffer,
        {
          where: { id: offerId },
          relations: {
            initiator: true,
            receiver: true,
          },
        },
      );

      if (!participants) {
        throw new NotFoundException(
          'Предложение не найдено',
        );
      }

      if (offer.status !== 'accepted') {
        throw new BadRequestException(
          'Предложение не принято или уже завершено',
        );
      }

      if (participants.initiator.id === userId) {
        if (offer.initiatorConfirmed) {
          throw new BadRequestException(
            'Вы уже подтвердили обмен',
          );
        }

        offer.initiatorConfirmed = true;
      } else if (participants.receiver.id === userId) {
        if (offer.receiverConfirmed) {
          throw new BadRequestException(
            'Вы уже подтвердили обмен',
          );
        }

        offer.receiverConfirmed = true;
      } else {
        throw new ForbiddenException(
          'Вы не участник этого обмена',
        );
      }

      // Ждём подтверждения обеих сторон.
      if (
        !offer.initiatorConfirmed ||
        !offer.receiverConfirmed
      ) {
        return manager.save(ExchangeOffer, offer);
      }

      // Получаем вещи предложения.
      const fullOffer = await manager.findOne(
        ExchangeOffer,
        {
          where: { id: offerId },
          relations: {
            offeredItem: true,
            requestedItem: true,
          },
        },
      );

      if (!fullOffer) {
        throw new NotFoundException(
          'Вещи обмена не найдены',
        );
      }

      // Блокируем обе вещи в одинаковом порядке.
      const sortedIds = [
        fullOffer.offeredItem.id,
        fullOffer.requestedItem.id,
      ].sort((a, b) => a - b);

      const lockedItems: Item[] = [];

      for (const id of sortedIds) {
        const item = await manager.findOne(Item, {
          where: { id },
          relations: { owner: true },
          lock: { mode: 'pessimistic_write' },
        });

        if (!item) {
          throw new NotFoundException(
            'Одна из вещей не найдена',
          );
        }

        lockedItems.push(item);
      }

      const offeredItem = lockedItems.find(
        (item) => item.id === fullOffer.offeredItem.id,
      )!;

      const requestedItem = lockedItems.find(
        (item) => item.id === fullOffer.requestedItem.id,
      )!;

      // Повторно проверяем владельцев.
      if (
        offeredItem.owner.id !== participants.initiator.id ||
        requestedItem.owner.id !== participants.receiver.id
      ) {
        throw new BadRequestException(
          'Владельцы вещей изменились. Обмен невозможен',
        );
      }

      if (
        offeredItem.status !== 'available' ||
        requestedItem.status !== 'available'
      ) {
        throw new BadRequestException(
          'Одна из вещей уже недоступна для обмена',
        );
      }

      // Меняем владельцев местами.
      const previousOwner = offeredItem.owner;

      offeredItem.owner = requestedItem.owner;
      requestedItem.owner = previousOwner;

      offeredItem.status = 'exchanged';
      requestedItem.status = 'exchanged';

      await manager.save(Item, [
        offeredItem,
        requestedItem,
      ]);

      offer.status = 'confirmed';

      return manager.save(ExchangeOffer, offer);
    });
  }
}
