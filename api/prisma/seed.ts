import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // clear old data (children first)
  await prisma.payment.deleteMany();
  await prisma.duesPeriod.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.club.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 10);

  const treasurer = await prisma.user.create({
    data: { name: 'Sokha Chan', email: 'treasurer@clubdues.com', passwordHash, role: 'TREASURER' },
  });
  const dara = await prisma.user.create({
    data: { name: 'Dara Sok', email: 'dara@clubdues.com', passwordHash, role: 'MEMBER' },
  });
  const sophea = await prisma.user.create({
    data: { name: 'Sophea Lim', email: 'sophea@clubdues.com', passwordHash, role: 'MEMBER' },
  });

  const coding = await prisma.club.create({
    data: {
      name: 'Coding Club',
      description: 'We meet every Friday to build small projects together.',
      duesAmount: 5,
      treasurerId: treasurer.id,
    },
  });
  const music = await prisma.club.create({
    data: {
      name: 'Music Club',
      description: 'Jam sessions and a concert at the end of each semester.',
      duesAmount: 3,
      treasurerId: treasurer.id,
    },
  });
  await prisma.club.create({
    data: {
      name: 'Football Club',
      description: 'Weekly matches and friendly games against other faculties.',
      duesAmount: 2,
      treasurerId: treasurer.id,
    },
  });

  const codingPeriod = await prisma.duesPeriod.create({
    data: {
      clubId: coding.id,
      name: 'Semester 2 2026',
      amount: 5,
      startDate: new Date('2026-09-01'),
      endDate: new Date('2027-01-31'),
    },
  });
  await prisma.duesPeriod.create({
    data: {
      clubId: music.id,
      name: 'Semester 2 2026',
      amount: 3,
      startDate: new Date('2026-09-01'),
      endDate: new Date('2027-01-31'),
    },
  });

  const m1 = await prisma.membership.create({
    data: { userId: dara.id, clubId: coding.id, status: 'ACTIVE' },
  });
  const m2 = await prisma.membership.create({
    data: { userId: sophea.id, clubId: coding.id, status: 'ACTIVE' },
  });
  await prisma.membership.create({
    data: { userId: dara.id, clubId: music.id, status: 'PENDING' },
  });

  // Dara paid in full (5 of 5), Sophea paid part (2 of 5, still owes 3)
  await prisma.payment.createMany({
    data: [
      { membershipId: m1.id, duesPeriodId: codingPeriod.id, amount: 5, note: 'Full payment' },
      { membershipId: m2.id, duesPeriodId: codingPeriod.id, amount: 2, note: 'First part' },
    ],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());