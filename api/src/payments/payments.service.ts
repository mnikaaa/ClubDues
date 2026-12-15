import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/current-user.decorator';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

const include = {
  duesPeriod: { select: { id: true, name: true, amount: true } },
  membership: {
    select: {
      id: true,
      userId: true,
      club: { select: { id: true, name: true, treasurerId: true } },
      user: { select: { id: true, name: true } },
    },
  },
};

@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreatePaymentDto, user: AuthUser) {
    const membership = await this.prisma.membership.findUnique({
      where: { id: dto.membershipId },
      include: { club: { select: { treasurerId: true } } },
    });
    if (!membership) throw new BadRequestException('membershipId does not exist');
    if (membership.club.treasurerId !== user.id) {
      throw new ForbiddenException('You can only record payments for your own clubs');
    }
    const period = await this.prisma.duesPeriod.findUnique({ where: { id: dto.duesPeriodId } });
    if (!period) throw new BadRequestException('duesPeriodId does not exist');
    if (period.clubId !== membership.clubId) {
      throw new BadRequestException("duesPeriodId does not belong to the membership's club");
    }
    return this.prisma.payment.create({ data: dto, include });
  }

  // treasurer: payments of their own clubs; member: only their own
  findAll(user: AuthUser, membershipId?: number) {
    const scope =
      user.role === 'TREASURER'
        ? { membership: { club: { treasurerId: user.id } } }
        : { membership: { userId: user.id } };
    return this.prisma.payment.findMany({
      where: { ...scope, ...(membershipId ? { membershipId } : {}) },
      include,
      orderBy: { id: 'asc' },
    });
  }

  private async getAllowed(id: number, user: AuthUser, ownerAllowed: boolean) {
    const payment = await this.prisma.payment.findUnique({ where: { id }, include });
    if (!payment) throw new NotFoundException(`Payment ${id} not found`);
    const isTreasurer = payment.membership.club.treasurerId === user.id;
    const isOwner = payment.membership.userId === user.id;
    if (!isTreasurer && !(ownerAllowed && isOwner)) {
      throw new ForbiddenException('You do not have access to this payment');
    }
    return payment;
  }

  findOne(id: number, user: AuthUser) {
    return this.getAllowed(id, user, true);
  }

  async update(id: number, dto: UpdatePaymentDto, user: AuthUser) {
    await this.getAllowed(id, user, false);
    return this.prisma.payment.update({ where: { id }, data: dto, include });
  }

  async remove(id: number, user: AuthUser) {
    await this.getAllowed(id, user, false);
    await this.prisma.payment.delete({ where: { id } });
  }
}