import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/current-user.decorator';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';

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

  findAll() {
    return this.prisma.club.findMany({ include, orderBy: { id: 'asc' } });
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
}