import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateDuesPeriodDto } from './create-dues-period.dto';

export class UpdateDuesPeriodDto extends PartialType(OmitType(CreateDuesPeriodDto, ['clubId'] as const)) {}