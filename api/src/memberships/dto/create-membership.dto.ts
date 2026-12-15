import { IsInt } from 'class-validator';

export class CreateMembershipDto {
  @IsInt()
  clubId: number;
}