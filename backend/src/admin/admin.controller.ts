import {
  Controller,
  Get,
  Delete,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
} from '@nestjs/common';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
} from '@nestjs/swagger';

import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Администрирование')
@ApiBearerAuth('JWT-auth')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('moderator')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}
    @Get('users')
@ApiOperation({ summary: 'Получить всех пользователей' })
findAllUsers() {
  return this.adminService.findAllUsers();
}

@Get('items')
@ApiOperation({ summary: 'Получить все объявления' })
findAllItems() {
  return this.adminService.findAllItems();
}

@Delete('users/:id')
@ApiOperation({ summary: 'Удалить обычного пользователя' })
removeUser(
  @Param('id', ParseIntPipe) id: number,
  @Request() req: { user: { id: number } },
) {
  return this.adminService.removeUser(id, req.user.id);
}

@Delete('items/:id')
@ApiOperation({ summary: 'Удалить объявление' })
removeItem(
  @Param('id', ParseIntPipe) id: number,
  @Request() req: { user: { id: number } },
) {
  return this.adminService.removeItem(id, req.user.id);
}
}