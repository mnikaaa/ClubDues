import {Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post,} from '@nestjs/common';
import { ClubsService } from './clubs.service';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/current-user.decorator';

@Controller('clubs')
export class ClubsController {
  constructor(private readonly clubsService: ClubsService) {}

  @Roles('TREASURER')
  @Post()
  create(@Body() dto: CreateClubDto, @CurrentUser() user: AuthUser) {
    return this.clubsService.create(dto, user.id);
  }

  @Get()
  findAll() {
    return this.clubsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clubsService.findOne(id);
  }

  @Roles('TREASURER')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateClubDto, @CurrentUser() user: AuthUser) {
    return this.clubsService.update(id, dto, user);
  }

  @Roles('TREASURER')
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.clubsService.remove(id, user);
  }
}