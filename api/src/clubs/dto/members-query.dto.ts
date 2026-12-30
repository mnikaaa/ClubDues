import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto';

export class MembersQueryDto extends PageQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  periodId?: number;

  @IsOptional()
  @IsIn(['PAID', 'UNPAID'], { message: 'status must be PAID or UNPAID' })
  status?: 'PAID' | 'UNPAID';
}