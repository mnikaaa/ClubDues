import { IsEnum } from 'class-validator';
import { MembershipStatus } from '@prisma/client';

export class UpdateMembershipDto {
  @IsEnum(MembershipStatus, { message: 'status must be PENDING or ACTIVE' })
  status: MembershipStatus;
}