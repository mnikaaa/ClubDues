import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DuesPeriodsService } from './dues-periods.service';
import { CreateDuesPeriodDto } from './dto/create-dues-period.dto';
import { UpdateDuesPeriodDto } from './dto/update-dues-period.dto';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/current-user.decorator';

@ApiTags('clubs')
@ApiBearerAuth()
@Controller('dues-periods')
export class DuesPeriodsController {
  constructor(private readonly duesPeriodsService: DuesPeriodsService) {}

  @Roles('TREASURER')
  @Post()
  create(@Body() dto: CreateDuesPeriodDto, @CurrentUser() user: AuthUser) {
    return this.duesPeriodsService.create(dto, user);
  }

  @Get()
  findAll(@Query('clubId', new ParseIntPipe({ optional: true })) clubId?: number) {
    return this.duesPeriodsService.findAll(clubId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.duesPeriodsService.findOne(id);
  }

  @Get(':id/balances')
  balances(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
    @Query('membershipId', new ParseIntPipe({ optional: true })) membershipId?: number,
  ) {
    if (status && status !== 'PAID' && status !== 'UNPAID') {
      throw new BadRequestException('status must be PAID or UNPAID');
    }
    return this.duesPeriodsService.balances(
      id,
      user,
      status as 'PAID' | 'UNPAID' | undefined,
      membershipId,
    );
  }

  @Roles('TREASURER')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDuesPeriodDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.duesPeriodsService.update(id, dto, user);
  }

  @Roles('TREASURER')
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.duesPeriodsService.remove(id, user);
  }
}