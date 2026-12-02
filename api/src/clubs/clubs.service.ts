import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';

const include = {
  treasurer: { select: { id: true, name: true } },
  _count: { select: { memberships: true } },
};

@Injectable()
export class ClubsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateClubDto) {
    const treasurer = await this.prisma.user.findUnique({ where: { id: dto.treasurerId } });
    if (!treasurer) throw new BadRequestException('treasurerId does not exist');
    return this.prisma.club.create({ data: dto, include });
  }

  findAll() {
    return this.prisma.club.findMany({ include, orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const club = await this.prisma.club.findUnique({ where: { id }, include });
    if (!club) throw new NotFoundException(`Club ${id} not found`);
    return club;
  }

  async update(id: number, dto: UpdateClubDto) {
    await this.findOne(id);
    return this.prisma.club.update({ where: { id }, data: dto, include });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.$transaction([
      this.prisma.membership.deleteMany({ where: { clubId: id } }),
      this.prisma.club.delete({ where: { id } }),
    ]);
  }
}