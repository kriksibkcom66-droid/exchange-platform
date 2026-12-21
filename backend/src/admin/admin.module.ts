import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AuthModule } from '../auth/auth.module';
import { ItemsModule } from '../items/items.module';

import { User } from '../entities/user.entity';
import { Item } from '../entities/item.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Item]),
    AuthModule,
    ItemsModule,
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}