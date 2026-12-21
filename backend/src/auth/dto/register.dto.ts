import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'Юрий', description: 'Имя пользователя' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'user@example.com', description: 'Электронная почта' })
  @IsEmail()
  @MaxLength(255)
  email: string;

  @ApiProperty({ example: 'MyPassword123', description: 'Пароль минимум 8 символов' })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;
}