import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCategoryDto {
  @ApiProperty({
    example: 'Электроника',
    description: 'Название категории',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}
