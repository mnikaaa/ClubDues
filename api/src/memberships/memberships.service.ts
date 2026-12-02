import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMembershipDto } from './dto/create-membership.dto';
import { UpdateMembershipDto } from './dto/update-membership.dto';

const include = {
  user: { select: { id: true, name: true, email: true } },
  club: { select: { id: true, name: true } },
  _count: { select: { payments: true } },
};

@Injectable()
export class MembershipsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateMembershipDto) {
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new BadRequestException('userId does not exist');
    const club = await this.prisma.club.findUnique({ where: { id: dto.clubId } });
    if (!club) throw new BadRequestException('clubId does not exist');

    const exists = await this.prisma.membership.findUnique({
      where: { userId_clubId: { userId: dto.userId, clubId: dto.clubId } },
    });
    if (exists) throw new ConflictException('User already joined this club');

    return this.prisma.membership.create({ data: dto, include });
  }

  findAll(clubId?: number) {
    return this.prisma.membership.findMany({
      where: clubId ? { clubId } : {},
      include,
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const membership = await this.prisma.membership.findUnique({ where: { id }, include });
    if (!membership) throw new NotFoundException(`Membership ${id} not found`);
    return membership;
  }

  async update(id: number, dto: UpdateMembershipDto) {
    await this.findOne(id);
    return this.prisma.membership.update({ where: { id }, data: dto, include });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.membership.delete({ where: { id } });
  }
}