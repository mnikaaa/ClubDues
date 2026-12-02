import { IsInt } from 'class-validator';

export class CreateMembershipDto {
  @IsInt()
  userId: number;

  @IsInt()
  clubId: number;
}