import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { DuesPeriodsService } from './dues-periods.service';
import { CreateDuesPeriodDto } from './dto/create-dues-period.dto';
import { UpdateDuesPeriodDto } from './dto/update-dues-period.dto';

@Controller('dues-periods')
export class DuesPeriodsController {
  constructor(private readonly duesPeriodsService: DuesPeriodsService) {}

  @Post()
  create(@Body() dto: CreateDuesPeriodDto) {
    return this.duesPeriodsService.create(dto);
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
    @Query('status') status?: string,
    @Query('membershipId', new ParseIntPipe({ optional: true })) membershipId?: number,
  ) {
    if (status && status !== 'PAID' && status !== 'UNPAID') {
      throw new BadRequestException('status must be PAID or UNPAID');
    }
    return this.duesPeriodsService.balances(id, status as 'PAID' | 'UNPAID' | undefined, membershipId);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDuesPeriodDto) {
    return this.duesPeriodsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.duesPeriodsService.remove(id);
  }
}