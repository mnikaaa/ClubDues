import { IsDateString, IsInt, IsNotEmpty, IsNumber, IsPositive, IsString } from 'class-validator';

export class CreateDuesPeriodDto {
  @IsInt()
  clubId: number;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  @IsPositive({ message: 'amount must be a positive number' })
  amount: number;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;
}