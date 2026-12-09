import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreatePaymentDto) {
    const membership = await this.prisma.membership.findUnique({ where: { id: dto.membershipId } });
    if (!membership) throw new BadRequestException('membershipId does not exist');
    const period = await this.prisma.duesPeriod.findUnique({ where: { id: dto.duesPeriodId } });
    if (!period) throw new BadRequestException('duesPeriodId does not exist');
    if (period.clubId !== membership.clubId) {
      throw new BadRequestException("duesPeriodId does not belong to the membership's club");
    }
    return this.prisma.payment.create({ data: dto });
  }

  findAll(membershipId?: number) {
    return this.prisma.payment.findMany({
      where: membershipId ? { membershipId } : {},
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const payment = await this.prisma.payment.findUnique({ where: { id } });
    if (!payment) throw new NotFoundException(`Payment ${id} not found`);
    return payment;
  }

  async update(id: number, dto: UpdatePaymentDto) {
    await this.findOne(id);
    return this.prisma.payment.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.payment.delete({ where: { id } });
  }
}