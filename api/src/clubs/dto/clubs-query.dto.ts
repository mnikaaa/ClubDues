import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto';

export class ClubsQueryDto extends PageQueryDto {
  // mine=true returns only the clubs the logged-in treasurer owns
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  mine?: boolean;
}