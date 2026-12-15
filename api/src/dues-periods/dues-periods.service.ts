import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/current-user.decorator';
import { CreateDuesPeriodDto } from './dto/create-dues-period.dto';
import { UpdateDuesPeriodDto } from './dto/update-dues-period.dto';

@Injectable()
export class DuesPeriodsService {
  constructor(private prisma: PrismaService) {}

  private checkDates(start: string, end: string) {
    if (new Date(end) <= new Date(start)) {
      throw new BadRequestException('endDate must be after startDate');
    }
  }

  // loads a period and checks the user is the treasurer of its club
  private async getOwned(id: number, user: AuthUser) {
    const period = await this.prisma.duesPeriod.findUnique({
      where: { id },
      include: { club: { select: { treasurerId: true } } },
    });
    if (!period) throw new NotFoundException(`Dues period ${id} not found`);
    if (period.club.treasurerId !== user.id) {
      throw new ForbiddenException('You can only manage your own clubs');
    }
    return period;
  }

  async create(dto: CreateDuesPeriodDto, user: AuthUser) {
    const club = await this.prisma.club.findUnique({ where: { id: dto.clubId } });
    if (!club) throw new BadRequestException('clubId does not exist');
    if (club.treasurerId !== user.id) {
      throw new ForbiddenException('You can only manage your own clubs');
    }
    this.checkDates(dto.startDate, dto.endDate);
    return this.prisma.duesPeriod.create({
      data: { ...dto, startDate: new Date(dto.startDate), endDate: new Date(dto.endDate) },
    });
  }

  findAll(clubId?: number) {
    return this.prisma.duesPeriod.findMany({
      where: clubId ? { clubId } : {},
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const period = await this.prisma.duesPeriod.findUnique({ where: { id } });
    if (!period) throw new NotFoundException(`Dues period ${id} not found`);
    return period;
  }

  async update(id: number, dto: UpdateDuesPeriodDto, user: AuthUser) {
    const period = await this.getOwned(id, user);
    this.checkDates(
      dto.startDate ?? period.startDate.toISOString(),
      dto.endDate ?? period.endDate.toISOString(),
    );
    return this.prisma.duesPeriod.update({
      where: { id },
      data: {
        ...dto,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
    });
  }

  async remove(id: number, user: AuthUser) {
    await this.getOwned(id, user);
    const count = await this.prisma.payment.count({ where: { duesPeriodId: id } });
    if (count > 0) {
      throw new ConflictException('Period already has payments and cannot be deleted');
    }
    await this.prisma.duesPeriod.delete({ where: { id } });
  }

  // paid / unpaid is calculated here, never stored
  async balances(
    id: number,
    user: AuthUser,
    status?: 'PAID' | 'UNPAID',
    membershipId?: number,
  ) {
    const period = await this.prisma.duesPeriod.findUnique({
      where: { id },
      include: { club: { select: { treasurerId: true } } },
    });
    if (!period) throw new NotFoundException(`Dues period ${id} not found`);

    let onlyMembership = membershipId;
    if (user.role === 'TREASURER') {
      if (period.club.treasurerId !== user.id) {
        throw new ForbiddenException('You can only see balances of your own clubs');
      }
    } else {
      // a member only ever sees their own balance
      const own = await this.prisma.membership.findUnique({
        where: { userId_clubId: { userId: user.id, clubId: period.clubId } },
      });
      if (!own) throw new ForbiddenException('You are not a member of this club');
      onlyMembership = own.id;
    }

    const memberships = await this.prisma.membership.findMany({
      where: {
        clubId: period.clubId,
        status: 'ACTIVE',
        ...(onlyMembership ? { id: onlyMembership } : {}),
      },
      include: {
        user: { select: { id: true, name: true } },
        payments: { where: { duesPeriodId: id } },
      },
      orderBy: { id: 'asc' },
    });

    const rows = memberships.map((m) => {
      const paid = m.payments.reduce((sum, p) => sum + p.amount, 0);
      return {
        membershipId: m.id,
        user: m.user,
        amount: period.amount,
        paid,
        remaining: Math.max(period.amount - paid, 0),
        status: paid >= period.amount ? 'PAID' : 'UNPAID',
      };
    });
    return status ? rows.filter((r) => r.status === status) : rows;
  }
}