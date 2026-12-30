import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateDuesPeriodDto } from './create-dues-period.dto';

export class UpdateDuesPeriodDto extends PartialType(OmitType(CreateDuesPeriodDto, ['clubId'] as const)) {}