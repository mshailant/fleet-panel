import { Controller, Get, Post, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { VersionsService } from './versions.service';
import { JwtAuthGuard }    from '../auth/jwt.guard';
import { RolesGuard }      from '../auth/roles.guard';
import { Roles }           from '../auth/roles.decorator';
import { Role }            from '../auth/roles.enum';

@Controller('versions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class VersionsController {
  constructor(private readonly versionsService: VersionsService) {}

  @Get()
  findAll() { return this.versionsService.findAll(); }

  @Post()
  @Roles(Role.Admin)
  create(@Body() body: { version: string; notes?: string }) {
    return this.versionsService.create(body.version, body.notes);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  remove(@Param('id') id: string) {
    return this.versionsService.remove(+id);
  }
}
