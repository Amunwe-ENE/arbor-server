import { IsBoolean } from 'class-validator';

export class TogglePolicyDto {
  @IsBoolean()
  isActive: boolean;
}
