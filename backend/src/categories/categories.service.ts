
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Category } from '../entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  async findAll() {
    return this.categoryRepository.find({
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    const category = await this.categoryRepository.findOneBy({ id });

    if (!category) {
      throw new NotFoundException('Категория не найдена');
    }

    return category;
  }

  async create(dto: CreateCategoryDto) {
    const existing = await this.categoryRepository.findOneBy({
      name: dto.name,
    });

    if (existing) {
      throw new ConflictException('Такая категория уже существует');
    }

    const category = this.categoryRepository.create(dto);

    return this.categoryRepository.save(category);
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const category = await this.findOne(id);

    if (dto.name && dto.name !== category.name) {
      const existing = await this.categoryRepository.findOneBy({
        name: dto.name,
      });

      if (existing) {
        throw new ConflictException('Такая категория уже существует');
      }
    }

    Object.assign(category, dto);

    return this.categoryRepository.save(category);
  }

  async remove(id: number) {
    const category = await this.findOne(id);

    await this.categoryRepository.remove(category);

    return { message: 'Категория успешно удалена' };
  }
}
