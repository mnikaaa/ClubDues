import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClubsService } from './clubs.service';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';
import { ClubsQueryDto } from './dto/clubs-query.dto';
import { MembersQueryDto } from './dto/members-query.dto';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/current-user.decorator';

@ApiTags('clubs')
@ApiBearerAuth()
@Controller('clubs')
export class ClubsController {
  constructor(private readonly clubsService: ClubsService) {}

  @Roles('TREASURER')
  @Post()
  create(@Body() dto: CreateClubDto, @CurrentUser() user: AuthUser) {
    return this.clubsService.create(dto, user.id);
  }

  /** List clubs. Supports search by name, paging, and mine=true for a treasurer's own clubs. */
  @Get()
  findAll(@Query() query: ClubsQueryDto, @CurrentUser() user: AuthUser) {
    return this.clubsService.findAll(query, user);
  }

  @Roles('TREASURER')
  @Get(':id/members')
  members(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: MembersQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.clubsService.members(id, user, query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clubsService.findOne(id);
  }

  @Roles('TREASURER')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClubDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.clubsService.update(id, dto, user);
  }

  @Roles('TREASURER')
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.clubsService.remove(id, user);
  }
}