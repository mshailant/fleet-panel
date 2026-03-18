import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { CompaniesService } from './companies.service';
import { JwtAuthGuard }     from '../auth/jwt.guard';
import { RolesGuard }       from '../auth/roles.guard';
import { Roles }            from '../auth/roles.decorator';
import { Role }             from '../auth/roles.enum';

@Controller('companies')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  findAll() { return this.companiesService.findAll(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.companiesService.findOne(id); }

  @Post()
  @Roles(Role.Admin)
  create(@Body() body: { name: string; code: string }) {
    return this.companiesService.create(body.name, body.code);
  }

  @Put(':id')
  @Roles(Role.Admin)
  update(@Param('id') id: string, @Body() body: { name?: string; code?: string }) {
    return this.companiesService.update(id, body.name, body.code);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  remove(@Param('id') id: string) { return this.companiesService.remove(id); }
}
