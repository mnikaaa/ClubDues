import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/current-user.decorator';
import { toPage } from '../common/pagination';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';
import { ClubsQueryDto } from './dto/clubs-query.dto';
import { MembersQueryDto } from './dto/members-query.dto';

const include = {
  treasurer: { select: { id: true, name: true } },
  _count: { select: { memberships: true } },
};

@Injectable()
export class ClubsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateClubDto, treasurerId: number) {
    return this.prisma.club.create({ data: { ...dto, treasurerId }, include });
  }

  // search + pagination done by the database (where, skip, take)
  async findAll(query: ClubsQueryDto, user: AuthUser) {
    const where: Prisma.ClubWhereInput = {
      ...(query.search ? { name: { contains: query.search, mode: 'insensitive' } } : {}),
      ...(query.mine ? { treasurerId: user.id } : {}),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.club.findMany({
        where,
        include,
        orderBy: { id: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.club.count({ where }),
    ]);
    return toPage(data, total, query.page, query.limit);
  }

  async findOne(id: number) {
    const club = await this.prisma.club.findUnique({ where: { id }, include });
    if (!club) throw new NotFoundException(`Club ${id} not found`);
    return club;
  }

  // ownership check: only the club's own treasurer may change it
  private async assertOwner(id: number, user: AuthUser) {
    const club = await this.findOne(id);
    if (club.treasurerId !== user.id) {
      throw new ForbiddenException('You can only manage your own clubs');
    }
    return club;
  }

  async update(id: number, dto: UpdateClubDto, user: AuthUser) {
    await this.assertOwner(id, user);
    return this.prisma.club.update({ where: { id }, data: dto, include });
  }

  async remove(id: number, user: AuthUser) {
    await this.assertOwner(id, user);
    await this.prisma.$transaction([
      this.prisma.membership.deleteMany({ where: { clubId: id } }),
      this.prisma.club.delete({ where: { id } }),
    ]);
  }

  // Members of a club with their balance for one dues period.
  // Paid / unpaid is calculated (never stored), so the status filter and the
  // paging are applied here after the balances are worked out.
  async members(id: number, user: AuthUser, query: MembersQueryDto) {
    await this.assertOwner(id, user);

    if (query.status && !query.periodId) {
      throw new BadRequestException('periodId is required to filter by paid or unpaid');
    }
    let period: { id: number; clubId: number; amount: number } | null = null;
    if (query.periodId) {
      period = await this.prisma.duesPeriod.findUnique({ where: { id: query.periodId } });
      if (!period || period.clubId !== id) {
        throw new BadRequestException('periodId does not belong to this club');
      }
    }

    const memberships = await this.prisma.membership.findMany({
      where: { clubId: id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        payments: { where: { duesPeriodId: period?.id ?? -1 } },
      },
      orderBy: { id: 'asc' },
    });

    const all = memberships.map((m) => {
      const paid = m.payments.reduce((sum, p) => sum + p.amount, 0);
      const balance =
        period && m.status === 'ACTIVE'
          ? {
              amount: period.amount,
              paid,
              remaining: Math.max(period.amount - paid, 0),
              status: (paid >= period.amount ? 'PAID' : 'UNPAID') as 'PAID' | 'UNPAID',
            }
          : null;
      return { membershipId: m.id, membershipStatus: m.status, user: m.user, balance };
    });

    const summary = {
      active: all.filter((r) => r.membershipStatus === 'ACTIVE').length,
      paid: all.filter((r) => r.balance?.status === 'PAID').length,
      unpaid: all.filter((r) => r.balance?.status === 'UNPAID').length,
      collected: all.reduce((sum, r) => sum + (r.balance?.paid ?? 0), 0),
    };

    const q = query.search?.trim().toLowerCase();
    let rows = all.filter((r) => !q || r.user.name.toLowerCase().includes(q));
    if (query.status) rows = rows.filter((r) => r.balance?.status === query.status);

    const data = rows.slice((query.page - 1) * query.limit, query.page * query.limit);
    return { ...toPage(data, rows.length, query.page, query.limit), summary };
  }
}