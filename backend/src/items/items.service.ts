
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { unlink } from 'fs/promises';
import { basename, join } from 'path';
import { Repository } from 'typeorm';
import { UpdateItemDto } from './dto/update-item.dto';
import { Item } from '../entities/item.entity';
import { Category } from '../entities/category.entity';
import { User } from '../entities/user.entity';
import { ExchangeOffer } from '../entities/exchange-offer.entity';
import { CreateItemDto } from './dto/create-item.dto';
import { QueryItemsDto } from './dto/query-items.dto';

// Папка uploads — та же, что в imageStorage контроллера (./uploads).
const UPLOADS_DIR = './uploads';

async function deleteImageFile(imagePath: string | null | undefined) {
  if (!imagePath || !imagePath.startsWith('/uploads/')) return;

  try {
    // basename защищает от выхода за пределы папки uploads
    await unlink(join(UPLOADS_DIR, basename(imagePath)));
  } catch {
    // Файла может уже не быть — для пользователя это не ошибка.
  }
}

@Injectable()
export class ItemsService {
  constructor(
    @InjectRepository(Item)
    private readonly itemRepository: Repository<Item>,

    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

    async create(
      dto: CreateItemDto,
      userId: number,
      file?: Express.Multer.File,
    ) {
    const category = await this.categoryRepository.findOneBy({
      id: dto.categoryId,
    });

    if (!category) {
      await deleteImageFile(file && `/uploads/${file.filename}`);
      throw new NotFoundException('Категория не найдена');
    }


    const user = await this.userRepository.findOneBy({
      id: userId,
    });

    if (!user) {
      await deleteImageFile(file && `/uploads/${file.filename}`);
      throw new NotFoundException('Пользователь не найден');
    }

    const item = this.itemRepository.create({
      title: dto.title.trim(),
      description: dto.description?.trim() || null,
      imagePath: file ? `/uploads/${file.filename}` : null,
      owner: user,
      category,
      status: 'available',
    });

    const savedItem = await this.itemRepository.save(item);

    return {
      message: 'Объявление успешно создано',
      item: {
        id: savedItem.id,
        title: savedItem.title,
        description: savedItem.description,
        imagePath: savedItem.imagePath,
        status: savedItem.status,
        category: {
          id: category.id,
          name: category.name,
        },
        owner: {
          id: user.id,
          name: user.name,
        },
      },
    };
  }

  async findAll(query: QueryItemsDto) {
  const { search, categoryId } = query;

  const page = query.page ?? 1;
  const limit = query.limit ?? 10;

  const queryBuilder = this.itemRepository
    .createQueryBuilder('item')
    .leftJoin('item.owner', 'owner')
    .leftJoin('item.category', 'category')
    .select([
      'item.id',
      'item.title',
      'item.description',
      'item.imagePath',
      'item.status',
      'owner.id',
      'owner.name',
      'category.id',
      'category.name',
    ])
    .where('item.status = :status', {
      status: 'available',
    });

  // Поиск по названию
  if (search?.trim()) {
    queryBuilder.andWhere('item.title ILIKE :search', {
      search: `%${search.trim()}%`,
    });
  }

  // Фильтрация по категории
  if (categoryId !== undefined) {
    queryBuilder.andWhere('category.id = :categoryId', {
      categoryId,
    });
  }

  // Пагинация
  const [items, total] = await queryBuilder
    .orderBy('item.id', 'DESC')
    .skip((page - 1) * limit)
    .take(limit)
    .getManyAndCount();

  return {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

  async findOne(id: number) {
    const item = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoin('item.owner', 'owner')
      .leftJoin('item.category', 'category')
      .select([
        'item.id',
        'item.title',
        'item.description',
        'item.imagePath',
        'item.status',
        'owner.id',
        'owner.name',
        'category.id',
        'category.name',
      ])
      .where('item.id = :id', { id })
      .getOne();

    if (!item) {
      throw new NotFoundException('Объявление не найдено');
    }

    return item;
  }

  async update(
    id: number,
    userId: number,
    dto: UpdateItemDto,
    file?: Express.Multer.File,
  ) {
    const newImagePath = file ? `/uploads/${file.filename}` : null;

    try {
      const item = await this.itemRepository.findOne({
        where: {
          id,
          owner: { id: userId },
        },
        relations: {
          owner: true,
          category: true,
        },
      });

      if (!item) {
        throw new NotFoundException(
          'Объявление не найдено или у вас нет доступа к нему',
        );
      }

      if (item.status === 'exchanged') {
        throw new BadRequestException('Обменянную вещь нельзя редактировать');
      }

      if (dto.categoryId !== undefined) {
        const category = await this.categoryRepository.findOneBy({
          id: dto.categoryId,
        });

        if (!category) {
          throw new NotFoundException('Категория не найдена');
        }

        item.category = category;
      }

      if (dto.title !== undefined) {
        item.title = dto.title.trim();
      }

      if (dto.description !== undefined) {
        item.description = dto.description.trim() || null;
      }

      const oldImagePath = item.imagePath;

      if (newImagePath) {
        item.imagePath = newImagePath;
      }

      await this.itemRepository.save(item);

      // Старое фото удаляем только после успешного сохранения.
      if (newImagePath) {
        await deleteImageFile(oldImagePath);
      }

      return {
        message: 'Объявление успешно обновлено',
        item: {
          id: item.id,
          title: item.title,
          description: item.description,
          imagePath: item.imagePath,
          status: item.status,
          category: {
            id: item.category.id,
            name: item.category.name,
          },
        },
      };
    } catch (error) {
      // Загруженное фото не должно остаться на диске, если правка не прошла.
      await deleteImageFile(newImagePath);
      throw error;
    }
  }

  async remove(id: number, userId: number, role = 'user') {
    const isModerator = role === 'moderator';

    const item = await this.itemRepository.findOne({
      where: isModerator ? { id } : { id, owner: { id: userId } },
    });

    if (!item) {
      throw new NotFoundException(
        'Объявление не найдено или у вас нет доступа к нему',
      );
    }

    if (item.status === 'exchanged') {
      throw new BadRequestException(
        'Обменянную вещь нельзя удалить: она хранится в истории обменов',
      );
    }

    // Удаление вещи каскадно удалило бы её предложения обмена.
    const activeOffer = await this.itemRepository.manager
      .createQueryBuilder(ExchangeOffer, 'offer')
      .where('offer.status IN (:...statuses)', {
        statuses: ['pending', 'accepted'],
      })
      .andWhere(
        '(offer.offered_item_id = :id OR offer.requested_item_id = :id)',
        { id },
      )
      .getOne();

    if (activeOffer) {
      throw new BadRequestException(
        'Вещь участвует в активном предложении обмена. Сначала завершите или отклоните его',
      );
    }

    const imagePath = item.imagePath;

    await this.itemRepository.remove(item);
    await deleteImageFile(imagePath);

    return {
      message: 'Объявление успешно удалено',
    };
  }
  async findMy(userId: number) {
    return this.itemRepository.find({
      where: {
        owner: { id: userId },
      },
      relations: {
        category: true,
      },
      order: {
        id: 'DESC',
      },
    });
  }
}
