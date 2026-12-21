import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { unlink } from 'fs/promises';
import { basename, join } from 'path';
import { ItemsService } from '../items/items.service';
import { User } from '../entities/user.entity';
import { Item } from '../entities/item.entity';

const UPLOADS_DIR = join(process.cwd(), 'uploads');

async function deleteImageFile(imagePath: string | null) {
  if (!imagePath || !imagePath.startsWith('/uploads/')) {
    return;
  }

  try {
    await unlink(join(UPLOADS_DIR, basename(imagePath)));
  } catch (error) {
    console.error('Не удалось удалить фотографию:', imagePath, error);
  }
}

@Injectable()
export class AdminService {
  constructor(
    private readonly itemsService: ItemsService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(Item)
    private readonly itemRepository: Repository<Item>,

    private readonly dataSource: DataSource,
  ) {}

  async findAllUsers() {
    return this.userRepository.find({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      order: {
        id: 'DESC',
      },
    });
  }

  async removeUser(id: number, moderatorId: number) {
    if (id === moderatorId) {
      throw new ForbiddenException(
        'Нельзя удалить собственную учётную запись',
      );
    }

    const imagePaths = await this.dataSource.transaction(
      async (manager) => {
        const user = await manager.findOne(User, {
          where: { id },
        });

        if (!user) {
          throw new NotFoundException('Пользователь не найден');
        }

        if (user.role === 'moderator') {
          throw new ForbiddenException(
            'Нельзя удалить другого модератора',
          );
        }

        const items = await manager.find(Item, {
          where: {
            owner: { id },
          },
          select: {
            id: true,
            imagePath: true,
          },
        });

        await manager.delete(User, { id });

        return items
          .map((item) => item.imagePath)
          .filter((path): path is string => Boolean(path));
      },
    );

    // Файлы удаляем только после успешного удаления пользователя из БД.
    await Promise.all(imagePaths.map(deleteImageFile));

    return {
      message: 'Пользователь успешно удалён',
    };
  }
  async findAllItems() {
  return this.itemRepository.find({
    relations: {
      owner: true,
      category: true,
    },
    select: {
      id: true,
      title: true,
      description: true,
      imagePath: true,
      status: true,
      owner: {
        id: true,
        name: true,
        email: true,
      },
      category: {
        id: true,
        name: true,
      },
    },
    order: {
      id: 'DESC',
    },
  });
}

async removeItem(id: number, moderatorId: number) {
  return this.itemsService.remove(id, moderatorId, 'moderator');
}
}