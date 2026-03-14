import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { JwtAuthGuard }    from '../auth/jwt.guard';

@Controller('settings')
@UseGuards(JwtAuthGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  getAll() { return this.settingsService.getAll(); }

  @Put()
  upsert(@Body() body: Record<string, string>) {
    return this.settingsService.upsert(body);
  }
}
