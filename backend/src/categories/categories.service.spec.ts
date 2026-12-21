
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';

import { CategoriesService } from './categories.service';
import { Category } from '../entities/category.entity';

describe('CategoriesService', () => {
  let service: CategoriesService;

  const categoryRepository = {
    find: jest.fn(),
    findOneBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: getRepositoryToken(Category),
          useValue: categoryRepository,
        },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all categories', async () => {
    const categories = [{ id: 1, name: 'Электроника' }];

    categoryRepository.find.mockResolvedValue(categories);

    const result = await service.findAll();

    expect(result).toEqual(categories);
    expect(categoryRepository.find).toHaveBeenCalled();
  });

  it('should return a category by id', async () => {
    const category = { id: 1, name: 'Электроника' };

    categoryRepository.findOneBy.mockResolvedValue(category);

    const result = await service.findOne(1);

    expect(result).toEqual(category);
  });

  it('should throw NotFoundException if category does not exist', async () => {
    categoryRepository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('should create a category', async () => {
    const dto = { name: 'Книги' };
    const category = { id: 1, name: 'Книги' };

    categoryRepository.findOneBy.mockResolvedValue(null);
    categoryRepository.create.mockReturnValue(category);
    categoryRepository.save.mockResolvedValue(category);

    const result = await service.create(dto);

    expect(result).toEqual(category);
    expect(categoryRepository.save).toHaveBeenCalledWith(category);
  });

  it('should throw ConflictException if category already exists', async () => {
    categoryRepository.findOneBy.mockResolvedValue({
      id: 1,
      name: 'Книги',
    });

    await expect(
      service.create({ name: 'Книги' }),
    ).rejects.toThrow(ConflictException);
  });

  it('should remove a category', async () => {
    const category = { id: 1, name: 'Книги' };

    categoryRepository.findOneBy.mockResolvedValue(category);
    categoryRepository.remove.mockResolvedValue(category);

    const result = await service.remove(1);

    expect(result).toEqual({
      message: 'Категория успешно удалена',
    });

    expect(categoryRepository.remove).toHaveBeenCalledWith(category);
  });
});
