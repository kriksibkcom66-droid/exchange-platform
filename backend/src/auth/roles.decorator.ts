import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

// Ограничивает маршрут указанными ролями, например @Roles('moderator').
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
