
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateItemDto } from './dto/update-item.dto';
import { Item } from '../entities/item.entity';
import { Category } from '../entities/category.entity';
import { User } from '../entities/user.entity';
import { CreateItemDto } from './dto/create-item.dto';
import { QueryItemsDto } from './dto/query-items.dto';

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
      throw new NotFoundException('Категория не найдена');
    }


    const user = await this.userRepository.findOneBy({
      id: userId,
    });

    if (!user) {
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

  async update(id: number, userId: number, dto: UpdateItemDto) {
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

    await this.itemRepository.save(item);

    return {
      message: 'Объявление успешно обновлено',
      item: {
        id: item.id,
        title: item.title,
        description: item.description,
        status: item.status,
        category: {
          id: item.category.id,
          name: item.category.name,
        },
      },
    };
  }

  async remove(id: number, userId: number) {
    const item = await this.itemRepository.findOne({
      where: {
        id,
        owner: { id: userId },
      },
    });

    if (!item) {
      throw new NotFoundException(
        'Объявление не найдено или у вас нет доступа к нему',
      );
    }

    await this.itemRepository.remove(item);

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
