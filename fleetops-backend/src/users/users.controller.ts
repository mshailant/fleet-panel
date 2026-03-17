import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards, Request } from '@nestjs/common';
import { UsersService }  from './users.service';
import { JwtAuthGuard }  from '../auth/jwt.guard';
import { RolesGuard }    from '../auth/roles.guard';
import { Roles }         from '../auth/roles.decorator';
import { Role }          from '../auth/roles.enum';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(Role.Admin)
  findAll() { return this.usersService.findAll(); }

  @Get('me')
  getMe(@Request() req: any) {
    return this.usersService.findOne(req.user.id);
  }

  @Get(':id')
  @Roles(Role.Admin)
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(+id);
  }

  @Post()
  @Roles(Role.Admin)
  create(@Body() body: any) {
    return this.usersService.create(body);
  }

  @Put(':id')
  @Roles(Role.Admin)
  update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    return this.usersService.update(+id, body, req.user.id);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  remove(@Param('id') id: string, @Request() req: any) {
    return this.usersService.remove(+id, req.user.id);
  }
}
