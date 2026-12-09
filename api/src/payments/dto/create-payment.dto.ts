import { IsInt, IsNumber, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';

export class CreatePaymentDto {
  @IsInt()
  membershipId: number;
  
  @IsInt()
  duesPeriodId: number;

  @IsNumber()
  @IsPositive({ message: 'amount must be a positive number' })
  amount: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}