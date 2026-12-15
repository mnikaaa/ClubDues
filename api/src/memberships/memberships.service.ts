import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/current-user.decorator';
import { CreateMembershipDto } from './dto/create-membership.dto';
import { UpdateMembershipDto } from './dto/update-membership.dto';

const include = {
  user: { select: { id: true, name: true, email: true } },
  club: { select: { id: true, name: true, treasurerId: true } },
  _count: { select: { payments: true } },
};

@Injectable()
export class MembershipsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateMembershipDto, user: AuthUser) {
    const club = await this.prisma.club.findUnique({ where: { id: dto.clubId } });
    if (!club) throw new BadRequestException('clubId does not exist');

    const exists = await this.prisma.membership.findUnique({
      where: { userId_clubId: { userId: user.id, clubId: dto.clubId } },
    });
    if (exists) throw new ConflictException('You already joined this club');

    return this.prisma.membership.create({
      data: { userId: user.id, clubId: dto.clubId },
      include,
    });
  }

  // treasurer: memberships of their own clubs; member: only their own
  findAll(user: AuthUser, clubId?: number) {
    const scope =
      user.role === 'TREASURER' ? { club: { treasurerId: user.id } } : { userId: user.id };
    return this.prisma.membership.findMany({
      where: { ...scope, ...(clubId ? { clubId } : {}) },
      include,
      orderBy: { id: 'asc' },
    });
  }

  private async getAllowed(id: number, user: AuthUser, ownerAllowed: boolean) {
    const membership = await this.prisma.membership.findUnique({ where: { id }, include });
    if (!membership) throw new NotFoundException(`Membership ${id} not found`);
    const isTreasurer = membership.club.treasurerId === user.id;
    const isOwner = membership.userId === user.id;
    if (!isTreasurer && !(ownerAllowed && isOwner)) {
      throw new ForbiddenException('You do not have access to this membership');
    }
    return membership;
  }

  findOne(id: number, user: AuthUser) {
    return this.getAllowed(id, user, true);
  }

  async update(id: number, dto: UpdateMembershipDto, user: AuthUser) {
    await this.getAllowed(id, user, false); // only the club's treasurer approves
    return this.prisma.membership.update({ where: { id }, data: dto, include });
  }

  async remove(id: number, user: AuthUser) {
    await this.getAllowed(id, user, true); // the member (leave) or the treasurer
    await this.prisma.membership.delete({ where: { id } });
  }
}