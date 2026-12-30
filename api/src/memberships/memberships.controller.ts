import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { MembershipsService } from './memberships.service';
import { CreateMembershipDto } from './dto/create-membership.dto';
import { UpdateMembershipDto } from './dto/update-membership.dto';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/current-user.decorator';

@ApiTags('clubs')
@ApiBearerAuth()
@Controller('memberships')
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Roles('MEMBER')
  @Post()
  create(@Body() dto: CreateMembershipDto, @CurrentUser() user: AuthUser) {
    return this.membershipsService.create(dto, user);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Query('clubId', new ParseIntPipe({ optional: true })) clubId?: number,
  ) {
    return this.membershipsService.findAll(user, clubId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.membershipsService.findOne(id, user);
  }

  @Roles('TREASURER')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMembershipDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.membershipsService.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.membershipsService.remove(id, user);
  }
}